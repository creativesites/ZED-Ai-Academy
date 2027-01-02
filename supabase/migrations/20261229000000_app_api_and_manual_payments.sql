-- Backs /api/v1 for the CS Learn apps, and payments without a gateway.
--  * There is no payment gateway yet. A student sends money by mobile money, and the academy confirms it.
--  * Every payment lives in `orders`. `provider` says how it is settled: 'manual' now, a gateway's name later.
--  * Deciding a payment and opening the course happen in one transaction, in decide_manual_payment().
--  * api_requests makes writes safe to retry on a bad network.
-- Idempotent: safe to re-run. All access is through the server (service role); RLS is on with no policies.

BEGIN;

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS provider text NOT NULL DEFAULT 'manual',
  ADD COLUMN IF NOT EXISTS payer_phone text,
  ADD COLUMN IF NOT EXISTS payer_reference text,
  ADD COLUMN IF NOT EXISTS decided_by text,
  ADD COLUMN IF NOT EXISTS decided_at timestamptz,
  ADD COLUMN IF NOT EXISTS decision_note text;

-- Checkouts started through the old gateway keep their status, but aren't offered for confirming by hand.
UPDATE public.orders SET provider = 'paychangu' WHERE payment_reference LIKE 'zaa-%' AND provider = 'manual';

-- One payment waiting per person per course.
CREATE UNIQUE INDEX IF NOT EXISTS orders_one_waiting_manual
  ON public.orders (user_id, course_id) WHERE status = 'pending' AND provider = 'manual';
CREATE INDEX IF NOT EXISTS orders_company_waiting
  ON public.orders (company_id, created_at) WHERE status = 'pending';

-- Enrolments already waiting for payment get an order, so they show up for the academy too.
INSERT INTO public.orders (user_id, course_id, company_id, amount, currency, status, provider, payer_phone, created_at)
SELECT e.user_id, e.course_id, e.company_id, COALESCE(c.price_amount, 0), 'ZMW', 'pending', 'manual', e.student_phone, e.enrolled_at
FROM public.enrollments e JOIN public.courses c ON c.id = e.course_id
WHERE e.status = 'pending_payment'
ON CONFLICT DO NOTHING;

-- Where an academy receives money.
CREATE TABLE IF NOT EXISTS public.payment_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id text NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  method text NOT NULL CHECK (method IN ('mtn', 'airtel', 'zamtel', 'bank', 'cash')),
  account_name text NOT NULL,
  account_number text NOT NULL,
  position int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS payment_accounts_company ON public.payment_accounts (company_id, position);
ALTER TABLE public.payment_accounts ENABLE ROW LEVEL SECURITY;

-- Swaps an academy's whole list in one step, so students never see half of it.
CREATE OR REPLACE FUNCTION public.set_payment_accounts(p_company text, p_accounts jsonb)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  DELETE FROM payment_accounts WHERE company_id = p_company;
  INSERT INTO payment_accounts (company_id, method, account_name, account_number, position)
  SELECT p_company, a->>'method', a->>'name', a->>'number', i FROM jsonb_array_elements(p_accounts) WITH ORDINALITY x(a, i);
END $$;

-- p_decision: 'confirm' (money arrived), 'not_found' (it didn't), 'reopen' (undo either).
CREATE OR REPLACE FUNCTION public.decide_manual_payment(p_order uuid, p_by text, p_decision text, p_note text DEFAULT NULL)
RETURNS public.orders LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE o public.orders; v_title text;
BEGIN
  SELECT * INTO o FROM orders WHERE id = p_order AND provider = 'manual' FOR UPDATE;
  IF NOT FOUND OR o.course_id IS NULL THEN RAISE EXCEPTION 'payment_not_found' USING ERRCODE = 'P0002'; END IF;
  SELECT title INTO v_title FROM courses WHERE id = o.course_id;

  IF p_decision = 'confirm' THEN
    IF o.status = 'paid' THEN RETURN o; END IF;
    IF o.status <> 'pending' THEN RAISE EXCEPTION 'payment_already_decided' USING ERRCODE = 'P0001'; END IF;
    UPDATE orders SET status = 'paid', paid_at = now(), decided_by = p_by, decided_at = now(), decision_note = p_note
      WHERE id = o.id RETURNING * INTO o;
    INSERT INTO enrollments (user_id, course_id, company_id, source, status, order_id)
      VALUES (o.user_id, o.course_id, o.company_id, 'individual_purchase', 'active', o.id)
      ON CONFLICT (user_id, course_id) DO UPDATE SET status = 'active', order_id = EXCLUDED.order_id;
    IF o.coupon_code IS NOT NULL THEN
      UPDATE coupons SET uses_count = uses_count + 1 WHERE code = o.coupon_code;
    END IF;
    INSERT INTO notifications (user_id, type, title, body, data) VALUES
      (o.user_id, 'payment_confirmed', v_title || ' is open', 'Your payment was received.', jsonb_build_object('courseId', o.course_id));
  ELSIF p_decision = 'not_found' THEN
    IF o.status = 'failed' THEN RETURN o; END IF;
    IF o.status <> 'pending' THEN RAISE EXCEPTION 'payment_already_decided' USING ERRCODE = 'P0001'; END IF;
    UPDATE orders SET status = 'failed', decided_by = p_by, decided_at = now(), decision_note = p_note
      WHERE id = o.id RETURNING * INTO o;
    INSERT INTO notifications (user_id, type, title, body, data) VALUES
      (o.user_id, 'payment_not_found', 'We couldn''t find your payment', 'Check the details for ' || v_title || ' and send them again.', jsonb_build_object('courseId', o.course_id));
  ELSIF p_decision = 'reopen' THEN
    IF o.status = 'pending' THEN RETURN o; END IF;
    IF o.decided_at IS NULL OR o.status NOT IN ('paid', 'failed') THEN RAISE EXCEPTION 'payment_already_decided' USING ERRCODE = 'P0001'; END IF;
    -- The student may have sent new details since. Those are the ones to decide on.
    IF EXISTS (SELECT 1 FROM orders WHERE user_id = o.user_id AND course_id = o.course_id AND status = 'pending' AND provider = 'manual') THEN
      RAISE EXCEPTION 'payment_already_decided' USING ERRCODE = 'P0001';
    END IF;
    IF o.status = 'paid' THEN
      UPDATE enrollments SET status = 'pending_payment' WHERE user_id = o.user_id AND course_id = o.course_id AND order_id = o.id;
      IF o.coupon_code IS NOT NULL THEN
        UPDATE coupons SET uses_count = GREATEST(0, uses_count - 1) WHERE code = o.coupon_code;
      END IF;
    END IF;
    DELETE FROM notifications WHERE user_id = o.user_id AND type IN ('payment_confirmed', 'payment_not_found')
      AND data->>'courseId' = o.course_id::text AND created_at >= o.decided_at;
    UPDATE orders SET status = 'pending', paid_at = NULL, decided_by = NULL, decided_at = NULL, decision_note = NULL
      WHERE id = o.id RETURNING * INTO o;
  ELSE
    RAISE EXCEPTION 'unknown decision %', p_decision;
  END IF;
  RETURN o;
END $$;

-- One row per write from an app. A repeat of the same key gets the first answer back.
CREATE TABLE IF NOT EXISTS public.api_requests (
  user_id text NOT NULL,
  key text NOT NULL,
  request_hash text NOT NULL,
  status int,
  response jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, key)
);
CREATE INDEX IF NOT EXISTS api_requests_created ON public.api_requests (created_at);
ALTER TABLE public.api_requests ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.payment_accounts, public.api_requests FROM anon, authenticated;
GRANT ALL ON public.payment_accounts, public.api_requests TO service_role;
REVOKE EXECUTE ON FUNCTION public.decide_manual_payment(uuid, text, text, text), public.set_payment_accounts(text, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.decide_manual_payment(uuid, text, text, text), public.set_payment_accounts(text, jsonb) TO service_role;

COMMIT;
