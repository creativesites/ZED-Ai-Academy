export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type UserRole = "learner" | "teacher" | "instructor" | "company_admin" | "super_admin";
export type CompanyMemberRole = "learner" | "teacher" | "instructor" | "company_admin";
export type CourseStatus = "draft" | "published" | "archived";
export type PriceType = "free" | "one_time" | "subscription_only" | "both";
export type CourseLevel = "beginner" | "intermediate" | "advanced";
export type ContentBlockType = "video" | "text" | "quiz" | "resource" | "image" | "callout" | "tool_spotlight" | "before_after" | "ai_prompt" | "steps" | "checklist" | "key_takeaway" | "expert_note" | "comparison_table" | "case_study" | "meeting" | "practice_exercise" | "learning_objectives" | "glossary" | "discussion_prompt" | "assignment" | "risk_assessment" | "tutor_session";
export type OrderStatus = "pending" | "paid" | "failed" | "refunded";
export type SubscriptionStatus = "active" | "cancelled" | "expired" | "past_due";
export type MemberStatus = "invited" | "active" | "deactivated";
export type EnrollmentSource = "individual_purchase" | "subscription" | "company_seat" | "gift" | "manual_admin";
export type EnrollmentStatus = "pending_payment" | "active" | "revoked";
export type DiscountType = "percent" | "fixed";
export type ReferralStatus = "pending" | "converted";
export type LiveSessionBookingStatus =
  | "requested"
  | "confirmed"
  | "declined"
  | "reschedule_requested"
  | "cancelled_by_learner"
  | "cancelled_by_instructor"
  | "completed"
  | "no_show";
export type AvailabilityExceptionKind = "unavailable" | "extra_available";
export type PracticeSubmissionStatus = "draft" | "submitted" | "scored" | "needs_review" | "reviewed";
export type PracticeReviewStatus = "reviewed" | "resubmission_requested";
export type TutorMode = "live" | "voice" | "text";
export type TutorOrigin = "lesson" | "assignment" | "practice" | "ask" | "placement";
export type TutorSessionStatus = "active" | "completed" | "abandoned" | "flagged";
export type TutorScenarioVisibility = "course" | "tenant_library" | "platform";
export type TutorScenarioStyle = "scene" | "guided_lesson" | "oral_check";
export type TutorScenarioStatus = "draft" | "published" | "archived";
export type TutorVocabSource = "lesson" | "mistake" | "manual";
export type TutorUsageKind = "live_audio_in" | "live_audio_out" | "tts" | "transcribe" | "llm" | "image";

type R = [];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string | null;
          avatar_url: string | null;
          email: string | null;
          role: UserRole;
          company_id: string | null;
          bio: string | null;
          onboarding_completed: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name?: string | null;
          avatar_url?: string | null;
          email?: string | null;
          role?: UserRole;
          company_id?: string | null;
          bio?: string | null;
          onboarding_completed?: boolean;
          updated_at?: string;
        };
        Update: {
          full_name?: string | null;
          avatar_url?: string | null;
          email?: string | null;
          role?: UserRole;
          company_id?: string | null;
          bio?: string | null;
          onboarding_completed?: boolean;
          updated_at?: string;
        };
        Relationships: R;
      };
      companies: {
        Row: {
          id: string;
          name: string;
          slug: string;
          logo_url: string | null;
          primary_color: string | null;
          admin_id: string | null;
          is_session_active: boolean;
          active_session_id: string | null;
          active_room_name: string | null;
          home_template: string;
          home_content: Json;
          teacher_code: string | null;
          status: "active" | "suspended";
          suspended_reason: string | null;
          suspended_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          logo_url?: string | null;
          primary_color?: string | null;
          admin_id?: string | null;
          is_session_active?: boolean;
          active_session_id?: string | null;
          active_room_name?: string | null;
          home_template?: string;
          home_content?: Json;
          teacher_code?: string | null;
          status?: "active" | "suspended";
          suspended_reason?: string | null;
          suspended_at?: string | null;
          updated_at?: string;
        };
        Update: {
          name?: string;
          slug?: string;
          logo_url?: string | null;
          primary_color?: string | null;
          admin_id?: string | null;
          is_session_active?: boolean;
          active_session_id?: string | null;
          active_room_name?: string | null;
          home_template?: string;
          home_content?: Json;
          teacher_code?: string | null;
          status?: "active" | "suspended";
          suspended_reason?: string | null;
          suspended_at?: string | null;
          updated_at?: string;
        };
        Relationships: R;
      };
      company_members: {
        Row: {
          id: string;
          company_id: string;
          profile_id: string;
          status: MemberStatus;
          role: CompanyMemberRole;
          invited_at: string;
          joined_at: string | null;
          updated_at: string;
        };
        Insert: {
          company_id: string;
          profile_id: string;
          status?: MemberStatus;
          role?: CompanyMemberRole;
          joined_at?: string | null;
          updated_at?: string;
        };
        Update: {
          status?: MemberStatus;
          role?: CompanyMemberRole;
          joined_at?: string | null;
          updated_at?: string;
        };
        Relationships: R;
      };
      courses: {
        Row: {
          id: string;
          slug: string;
          title: string;
          description: string | null;
          thumbnail_url: string | null;
          category: string | null;
          level: CourseLevel | null;
          instructor_id: string | null;
          company_id: string | null;
          status: CourseStatus;
          price_type: PriceType;
          price_amount: number | null;
          is_featured: boolean;
          is_public_marketplace?: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          slug: string;
          title: string;
          description?: string | null;
          thumbnail_url?: string | null;
          category?: string | null;
          level?: CourseLevel | null;
          instructor_id?: string | null;
          company_id?: string | null;
          status?: CourseStatus;
          price_type?: PriceType;
          price_amount?: number | null;
          is_featured?: boolean;
          is_public_marketplace?: boolean;
        };
        Update: {
          slug?: string;
          title?: string;
          description?: string | null;
          thumbnail_url?: string | null;
          category?: string | null;
          level?: CourseLevel | null;
          company_id?: string | null;
          status?: CourseStatus;
          price_type?: PriceType;
          price_amount?: number | null;
          is_featured?: boolean;
          is_public_marketplace?: boolean;
        };
        Relationships: R;
      };
      modules: {
        Row: {
          id: string;
          course_id: string;
          title: string;
          position: number;
          created_at: string;
        };
        Insert: { course_id: string; title: string; position: number };
        Update: { title?: string; position?: number };
        Relationships: R;
      };
      lessons: {
        Row: {
          id: string;
          module_id: string;
          title: string;
          position: number;
          is_preview: boolean;
          created_at: string;
        };
        Insert: {
          module_id: string;
          title: string;
          position: number;
          is_preview?: boolean;
        };
        Update: { title?: string; position?: number; is_preview?: boolean };
        Relationships: R;
      };
      content_blocks: {
        Row: {
          id: string;
          lesson_id: string;
          type: ContentBlockType;
          position: number;
          content: Json;
          created_at: string;
        };
        Insert: {
          lesson_id: string;
          type: ContentBlockType;
          position: number;
          content: Json;
        };
        Update: { type?: ContentBlockType; position?: number; content?: Json };
        Relationships: R;
      };
      site_settings: {
        Row: {
          key: string;
          value: Json;
          updated_at: string;
        };
        Insert: {
          key: string;
          value: Json;
          updated_at?: string;
        };
        Update: {
          value?: Json;
          updated_at?: string;
        };
        Relationships: R;
      };
      user_platforms: {
        Row: {
          user_id: string;
          platform: string;
          last_seen_at: string;
        };
        Insert: {
          user_id: string;
          platform: string;
          last_seen_at?: string;
        };
        Update: {
          platform?: string;
          last_seen_at?: string;
        };
        Relationships: R;
      };
      quizzes: {
        Row: {
          id: string;
          lesson_id: string;
          title: string | null;
          pass_threshold: number;
          max_attempts: number;
          created_at: string;
        };
        Insert: {
          lesson_id: string;
          title?: string | null;
          pass_threshold?: number;
          max_attempts?: number;
        };
        Update: { title?: string | null; pass_threshold?: number; max_attempts?: number };
        Relationships: R;
      };
      quiz_questions: {
        Row: {
          id: string;
          quiz_id: string;
          question: string;
          options: Json;
          correct_indices: number[];
          explanation: string | null;
          position: number;
        };
        Insert: {
          quiz_id: string;
          question: string;
          options: Json;
          correct_indices: number[];
          explanation?: string | null;
          position: number;
        };
        Update: {
          question?: string;
          options?: Json;
          correct_indices?: number[];
          explanation?: string | null;
          position?: number;
        };
        Relationships: R;
      };
      quiz_attempts: {
        Row: {
          id: string;
          quiz_id: string;
          user_id: string;
          answers: Json;
          score: number;
          passed: boolean;
          created_at: string;
        };
        Insert: {
          quiz_id: string;
          user_id: string;
          answers: Json;
          score: number;
          passed: boolean;
        };
        Update: never;
        Relationships: R;
      };
      enrollments: {
        Row: {
          id: string;
          user_id: string;
          course_id: string;
          company_id: string | null;
          enrolled_at: string;
          completed_at: string | null;
          source: EnrollmentSource;
          order_id: string | null;
          status: EnrollmentStatus;
          student_phone: string | null;
          notes: string | null;
        };
        Insert: {
          user_id: string;
          course_id: string;
          company_id?: string | null;
          source: EnrollmentSource;
          order_id?: string | null;
          status?: EnrollmentStatus;
          student_phone?: string | null;
          notes?: string | null;
        };
        Update: {
          company_id?: string | null;
          completed_at?: string | null;
          status?: EnrollmentStatus;
          notes?: string | null;
        };
        Relationships: R;
      };
      lesson_progress: {
        Row: {
          id: string;
          user_id: string;
          lesson_id: string;
          completed: boolean;
          completed_at: string | null;
        };
        Insert: {
          user_id: string;
          lesson_id: string;
          completed?: boolean;
          completed_at?: string | null;
        };
        Update: { completed?: boolean; completed_at?: string | null };
        Relationships: R;
      };
      bookmarks: {
        Row: {
          id: string;
          user_id: string;
          lesson_id: string;
          created_at: string;
        };
        Insert: { user_id: string; lesson_id: string };
        Update: never;
        Relationships: R;
      };
      notes: {
        Row: {
          id: string;
          user_id: string;
          lesson_id: string;
          content: string;
          updated_at: string;
        };
        Insert: { user_id: string; lesson_id: string; content: string };
        Update: { content?: string };
        Relationships: R;
      };
      certificates: {
        Row: {
          id: string;
          user_id: string;
          course_id: string;
          issued_at: string;
          file_url: string | null;
          public_id: string;
        };
        Insert: {
          user_id: string;
          course_id: string;
          file_url?: string | null;
          public_id: string;
        };
        Update: { file_url?: string | null };
        Relationships: R;
      };
      orders: {
        Row: {
          id: string;
          user_id: string;
          course_id: string | null;
          company_id: string | null;
          amount: number;
          currency: string;
          status: OrderStatus;
          payment_reference: string | null;
          payment_method: string | null;
          coupon_code?: string | null;
          discount_amount?: number;
          created_at: string;
          paid_at: string | null;
          provider: string;
          payer_phone: string | null;
          payer_reference: string | null;
          decided_by: string | null;
          decided_at: string | null;
          decision_note: string | null;
        };
        Insert: {
          user_id: string;
          course_id?: string | null;
          company_id?: string | null;
          amount: number;
          currency?: string;
          status?: OrderStatus;
          payment_reference?: string | null;
          payment_method?: string | null;
          coupon_code?: string | null;
          discount_amount?: number;
          paid_at?: string | null;
          provider?: string;
          payer_phone?: string | null;
          payer_reference?: string | null;
        };
        Update: {
          status?: OrderStatus;
          payment_reference?: string | null;
          payment_method?: string | null;
          paid_at?: string | null;
        };
        Relationships: R;
      };
      subscriptions: {
        Row: {
          id: string;
          user_id: string | null;
          company_id: string | null;
          plan: string;
          status: SubscriptionStatus;
          seat_count: number;
          current_period_start: string | null;
          current_period_end: string | null;
          processor_sub_id: string | null;
          created_at: string;
        };
        Insert: {
          user_id?: string | null;
          company_id?: string | null;
          plan: string;
          status?: SubscriptionStatus;
          seat_count?: number;
          current_period_start?: string | null;
          current_period_end?: string | null;
          processor_sub_id?: string | null;
        };
        Update: {
          status?: SubscriptionStatus;
          seat_count?: number;
          current_period_start?: string | null;
          current_period_end?: string | null;
        };
        Relationships: R;
      };
      reviews: {
        Row: {
          id: string;
          user_id: string;
          course_id: string;
          rating: number;
          comment: string | null;
          created_at: string;
        };
        Insert: {
          user_id: string;
          course_id: string;
          rating: number;
          comment?: string | null;
        };
        Update: { rating?: number; comment?: string | null };
        Relationships: R;
      };
      notifications: {
        Row: {
          id: string;
          user_id: string;
          type: string;
          title: string;
          body: string | null;
          read: boolean;
          data: Json;
          created_at: string;
        };
        Insert: {
          user_id: string;
          type?: string;
          title: string;
          body?: string | null;
          read?: boolean;
          data?: Json;
        };
        Update: { read?: boolean };
        Relationships: R;
      };
      discussions: {
        Row: {
          id: string;
          company_id: string | null;
          course_id: string | null;
          lesson_id: string | null;
          user_id: string;
          parent_id: string | null;
          content: string;
          is_public: boolean;
          status: "pending" | "approved" | "flagged" | "hidden";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          company_id?: string | null;
          course_id?: string | null;
          lesson_id?: string | null;
          user_id: string;
          parent_id?: string | null;
          content: string;
          is_public?: boolean;
          status?: "pending" | "approved" | "flagged" | "hidden";
        };
        Update: {
          content?: string;
          course_id?: string | null;
          is_public?: boolean;
          status?: "pending" | "approved" | "flagged" | "hidden";
        };
        Relationships: R;
      };
      coupons: {
        Row: {
          id: string;
          code: string;
          discount_type: DiscountType;
          discount_value: number;
          max_uses: number | null;
          uses_count: number;
          course_id: string | null;
          company_id?: string | null;
          starts_at?: string | null;
          expires_at: string | null;
          active: boolean;
          created_at: string;
        };
        Insert: {
          code: string;
          discount_type?: DiscountType;
          discount_value: number;
          max_uses?: number | null;
          course_id?: string | null;
          company_id?: string | null;
          starts_at?: string | null;
          expires_at?: string | null;
          active?: boolean;
        };
        Update: {
          active?: boolean;
          uses_count?: number;
          max_uses?: number | null;
          expires_at?: string | null;
        };
        Relationships: R;
      };
      referrals: {
        Row: {
          id: string;
          referrer_id: string;
          referred_id: string | null;
          referral_code: string;
          course_id: string | null;
          status: ReferralStatus;
          created_at: string;
        };
        Insert: {
          referrer_id: string;
          referred_id?: string | null;
          referral_code: string;
          course_id?: string | null;
          status?: ReferralStatus;
        };
        Update: { referred_id?: string | null; status?: ReferralStatus };
        Relationships: R;
      };
      contact_entries: {
        Row: {
          id: string;
          name: string;
          email: string;
          subject: string | null;
          message: string;
          status: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          email: string;
          subject?: string | null;
          message: string;
          status?: string;
          created_at?: string;
        };
        Update: {
          name?: string;
          email?: string;
          subject?: string | null;
          message?: string;
          status?: string;
          created_at?: string;
        };
        Relationships: R;
      };
      blog_comments: {
        Row: {
          id: string;
          post_id: string;
          user_id: string | null;
          name: string | null;
          email: string | null;
          content: string;
          parent_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          post_id: string;
          user_id?: string | null;
          name?: string | null;
          email?: string | null;
          content: string;
          parent_id?: string | null;
          created_at?: string;
        };
        Update: {
          content?: string;
          parent_id?: string | null;
          created_at?: string;
        };
        Relationships: R;
      };
      practice_sessions: {
        Row: {
          id: string;
          user_id: string;
          lesson_id: string;
          selected_tool: string;
          inputs: Record<string, Json>;
          output: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          lesson_id: string;
          selected_tool: string;
          inputs?: Record<string, Json>;
          output?: string;
          updated_at?: string;
        };
        Update: {
          selected_tool?: string;
          inputs?: Record<string, Json>;
          output?: string;
          updated_at?: string;
        };
        Relationships: R;
      };
      live_session_services: {
        Row: {
          id: string;
          instructor_id: string;
          course_id: string | null;
          lesson_id: string | null;
          title: string;
          description: string | null;
          duration_minutes: number;
          buffer_before_minutes: number;
          buffer_after_minutes: number;
          min_notice_hours: number;
          max_booking_days: number;
          requires_instructor_confirmation: boolean;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          instructor_id: string;
          course_id?: string | null;
          lesson_id?: string | null;
          title: string;
          description?: string | null;
          duration_minutes?: number;
          buffer_before_minutes?: number;
          buffer_after_minutes?: number;
          min_notice_hours?: number;
          max_booking_days?: number;
          requires_instructor_confirmation?: boolean;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          instructor_id?: string;
          course_id?: string | null;
          lesson_id?: string | null;
          title?: string;
          description?: string | null;
          duration_minutes?: number;
          buffer_before_minutes?: number;
          buffer_after_minutes?: number;
          min_notice_hours?: number;
          max_booking_days?: number;
          requires_instructor_confirmation?: boolean;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: R;
      };
      instructor_availability_rules: {
        Row: {
          id: string;
          instructor_id: string;
          weekday: number;
          start_time: string;
          end_time: string;
          timezone: string;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          instructor_id: string;
          weekday: number;
          start_time: string;
          end_time: string;
          timezone?: string;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          instructor_id?: string;
          weekday?: number;
          start_time?: string;
          end_time?: string;
          timezone?: string;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: R;
      };
      instructor_availability_exceptions: {
        Row: {
          id: string;
          instructor_id: string;
          date: string;
          timezone: string;
          start_time: string | null;
          end_time: string | null;
          kind: AvailabilityExceptionKind;
          reason: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          instructor_id: string;
          date: string;
          timezone?: string;
          start_time?: string | null;
          end_time?: string | null;
          kind: AvailabilityExceptionKind;
          reason?: string | null;
          created_at?: string;
        };
        Update: {
          instructor_id?: string;
          date?: string;
          timezone?: string;
          start_time?: string | null;
          end_time?: string | null;
          kind?: AvailabilityExceptionKind;
          reason?: string | null;
          created_at?: string;
        };
        Relationships: R;
      };
      live_session_bookings: {
        Row: {
          id: string;
          service_id: string;
          course_id: string | null;
          lesson_id: string | null;
          instructor_id: string;
          learner_id: string;
          status: LiveSessionBookingStatus;
          starts_at: string;
          ends_at: string;
          timezone: string;
          learner_notes: string | null;
          instructor_notes: string | null;
          meeting_agenda: Json;
          confirmed_at: string | null;
          declined_at: string | null;
          cancelled_at: string | null;
          completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          service_id: string;
          course_id?: string | null;
          lesson_id?: string | null;
          instructor_id: string;
          learner_id: string;
          status?: LiveSessionBookingStatus;
          starts_at: string;
          ends_at: string;
          timezone?: string;
          learner_notes?: string | null;
          instructor_notes?: string | null;
          meeting_agenda?: Json;
          confirmed_at?: string | null;
          declined_at?: string | null;
          cancelled_at?: string | null;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          service_id?: string;
          course_id?: string | null;
          lesson_id?: string | null;
          instructor_id?: string;
          learner_id?: string;
          status?: LiveSessionBookingStatus;
          starts_at?: string;
          ends_at?: string;
          timezone?: string;
          learner_notes?: string | null;
          instructor_notes?: string | null;
          meeting_agenda?: Json;
          confirmed_at?: string | null;
          declined_at?: string | null;
          cancelled_at?: string | null;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: R;
      };
      zoom_meetings: {
        Row: {
          id: string;
          booking_id: string;
          zoom_meeting_id: string;
          zoom_uuid: string | null;
          host_id: string | null;
          host_email: string | null;
          topic: string;
          start_url_encrypted: string | null;
          join_url: string | null;
          password_encrypted: string | null;
          settings: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          booking_id: string;
          zoom_meeting_id: string;
          zoom_uuid?: string | null;
          host_id?: string | null;
          host_email?: string | null;
          topic: string;
          start_url_encrypted?: string | null;
          join_url?: string | null;
          password_encrypted?: string | null;
          settings?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          booking_id?: string;
          zoom_meeting_id?: string;
          zoom_uuid?: string | null;
          host_id?: string | null;
          host_email?: string | null;
          topic?: string;
          start_url_encrypted?: string | null;
          join_url?: string | null;
          password_encrypted?: string | null;
          settings?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: R;
      };
      live_session_events: {
        Row: {
          id: string;
          booking_id: string;
          actor_id: string | null;
          event_type: string;
          metadata: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          booking_id: string;
          actor_id?: string | null;
          event_type: string;
          metadata?: Json;
          created_at?: string;
        };
        Update: never;
        Relationships: R;
      };
      live_session_attendance: {
        Row: {
          id: string;
          booking_id: string;
          user_id: string;
          role: "learner" | "instructor" | "admin";
          joined_at: string;
          left_at: string | null;
          duration_seconds: number | null;
          client_metadata: Json;
        };
        Insert: {
          id?: string;
          booking_id: string;
          user_id: string;
          role: "learner" | "instructor" | "admin";
          joined_at?: string;
          left_at?: string | null;
          duration_seconds?: number | null;
          client_metadata?: Json;
        };
        Update: {
          left_at?: string | null;
          duration_seconds?: number | null;
          client_metadata?: Json;
        };
        Relationships: R;
      };
      practice_exercise_submissions: {
        Row: {
          id: string;
          exercise_block_id: string;
          course_id: string;
          lesson_id: string;
          user_id: string;
          status: PracticeSubmissionStatus;
          attempt_number: number;
          text_response: string | null;
          studio_tool_id: string | null;
          studio_inputs: Json;
          studio_output: string | null;
          metadata: Json;
          submitted_at: string | null;
          scored_at: string | null;
          reviewed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          exercise_block_id: string;
          course_id: string;
          lesson_id: string;
          user_id: string;
          status?: PracticeSubmissionStatus;
          attempt_number?: number;
          text_response?: string | null;
          studio_tool_id?: string | null;
          studio_inputs?: Json;
          studio_output?: string | null;
          metadata?: Json;
          submitted_at?: string | null;
          scored_at?: string | null;
          reviewed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          status?: PracticeSubmissionStatus;
          attempt_number?: number;
          text_response?: string | null;
          studio_tool_id?: string | null;
          studio_inputs?: Json;
          studio_output?: string | null;
          metadata?: Json;
          submitted_at?: string | null;
          scored_at?: string | null;
          reviewed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: R;
      };
      practice_exercise_files: {
        Row: {
          id: string;
          submission_id: string;
          user_id: string;
          bucket_id: string;
          storage_path: string;
          file_name: string;
          mime_type: string;
          file_size: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          submission_id: string;
          user_id: string;
          bucket_id?: string;
          storage_path: string;
          file_name: string;
          mime_type: string;
          file_size: number;
          created_at?: string;
        };
        Update: {
          storage_path?: string;
          file_name?: string;
          mime_type?: string;
          file_size?: number;
        };
        Relationships: R;
      };
      practice_exercise_scores: {
        Row: {
          id: string;
          submission_id: string;
          score: number;
          max_score: number;
          rubric_breakdown: Json;
          feedback_summary: string | null;
          strengths: Json;
          improvements: Json;
          model: string | null;
          confidence: number | null;
          needs_instructor_review: boolean;
          raw_ai_response: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          submission_id: string;
          score: number;
          max_score?: number;
          rubric_breakdown?: Json;
          feedback_summary?: string | null;
          strengths?: Json;
          improvements?: Json;
          model?: string | null;
          confidence?: number | null;
          needs_instructor_review?: boolean;
          raw_ai_response?: Json;
          created_at?: string;
        };
        Update: {
          score?: number;
          max_score?: number;
          rubric_breakdown?: Json;
          feedback_summary?: string | null;
          strengths?: Json;
          improvements?: Json;
          model?: string | null;
          confidence?: number | null;
          needs_instructor_review?: boolean;
          raw_ai_response?: Json;
        };
        Relationships: R;
      };
      practice_exercise_reviews: {
        Row: {
          id: string;
          submission_id: string;
          reviewer_id: string;
          score_override: number | null;
          feedback: string | null;
          status: PracticeReviewStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          submission_id: string;
          reviewer_id: string;
          score_override?: number | null;
          feedback?: string | null;
          status?: PracticeReviewStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          score_override?: number | null;
          feedback?: string | null;
          status?: PracticeReviewStatus;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: R;
      };
      media_assets: {
        Row: {
          id: string;
          bucket: string;
          path: string;
          public_url: string;
          file_name: string;
          original_name: string;
          alt_text: string | null;
          caption: string | null;
          mime_type: string;
          size_bytes: number;
          width: number | null;
          height: number | null;
          metadata: Json;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          bucket?: string;
          path: string;
          public_url: string;
          file_name: string;
          original_name: string;
          alt_text?: string | null;
          caption?: string | null;
          mime_type: string;
          size_bytes: number;
          width?: number | null;
          height?: number | null;
          metadata?: Json;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          bucket?: string;
          path?: string;
          public_url?: string;
          file_name?: string;
          original_name?: string;
          alt_text?: string | null;
          caption?: string | null;
          mime_type?: string;
          size_bytes?: number;
          width?: number | null;
          height?: number | null;
          metadata?: Json;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: R;
      };
      page_media_slots: {
        Row: {
          id: string;
          page_key: string;
          slot_key: string;
          label: string;
          description: string | null;
          image_url: string | null;
          media_asset_id: string | null;
          alt_text: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          page_key: string;
          slot_key: string;
          label: string;
          description?: string | null;
          image_url?: string | null;
          media_asset_id?: string | null;
          alt_text?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          page_key?: string;
          slot_key?: string;
          label?: string;
          description?: string | null;
          image_url?: string | null;
          media_asset_id?: string | null;
          alt_text?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: R;
      };
      blog_posts: {
        Row: {
          id: string;
          slug: string;
          title: string;
          excerpt: string;
          category: string;
          author_name: string;
          read_time: string;
          tags: Json;
          content: Json;
          card_image_url: string | null;
          card_media_asset_id: string | null;
          hero_image_url: string | null;
          hero_media_asset_id: string | null;
          status: string;
          published_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          title: string;
          excerpt: string;
          category: string;
          author_name?: string;
          read_time: string;
          tags?: Json;
          content?: Json;
          card_image_url?: string | null;
          card_media_asset_id?: string | null;
          hero_image_url?: string | null;
          hero_media_asset_id?: string | null;
          status?: string;
          published_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          slug?: string;
          title?: string;
          excerpt?: string;
          category?: string;
          author_name?: string;
          read_time?: string;
          tags?: Json;
          content?: Json;
          card_image_url?: string | null;
          card_media_asset_id?: string | null;
          hero_image_url?: string | null;
          hero_media_asset_id?: string | null;
          status?: string;
          published_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: R;
      };
      site_assets: {
        Row: {
          id: string;
          key: string;
          url: string;
          description: string | null;
          page: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          key: string;
          url: string;
          description?: string | null;
          page?: string;
          updated_at?: string;
        };
        Update: {
          key?: string;
          url?: string;
          description?: string | null;
          page?: string;
          updated_at?: string;
        };
        Relationships: R;
      };
      announcements: {
        Row: {
          id: string;
          company_id: string;
          author_id: string;
          title: string;
          content: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          author_id: string;
          title: string;
          content: string;
          created_at?: string;
        };
        Update: {
          title?: string;
          content?: string;
        };
        Relationships: R;
      };
      class_schedules: {
        Row: {
          id: string;
          company_id: string;
          title: string;
          description: string | null;
          starts_at: string;
          ends_at: string;
          instructor_id: string | null;
          schedule_type: "live_session" | "workshop" | "assignment_due" | "other";
          day_of_week: number | null;
          start_time_only: string | null;
          end_time_only: string | null;
          topics_covered: string | null;
          is_recurring: boolean;
          group_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          title: string;
          description?: string | null;
          starts_at: string;
          ends_at: string;
          instructor_id?: string | null;
          schedule_type?: "live_session" | "workshop" | "assignment_due" | "other";
          day_of_week?: number | null;
          start_time_only?: string | null;
          end_time_only?: string | null;
          topics_covered?: string | null;
          is_recurring?: boolean;
          group_id?: string | null;
          created_at?: string;
        };
        Update: {
          title?: string;
          description?: string | null;
          starts_at?: string;
          ends_at?: string;
          instructor_id?: string | null;
          schedule_type?: "live_session" | "workshop" | "assignment_due" | "other";
          day_of_week?: number | null;
          start_time_only?: string | null;
          end_time_only?: string | null;
          topics_covered?: string | null;
          is_recurring?: boolean;
          group_id?: string | null;
        };
        Relationships: R;
      };
      classroom_groups: {
        Row: {
          id: string;
          company_id: string;
          name: string;
          description: string | null;
          course_id: string | null;
          academic_period: string | null;
          primary_teacher_id: string | null;
          status: string;
          color: string;
          is_session_active: boolean;
          active_room_name: string | null;
          active_schedule_id: string | null;
          active_session_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          name: string;
          description?: string | null;
          course_id?: string | null;
          academic_period?: string | null;
          primary_teacher_id?: string | null;
          status?: string;
          color?: string;
          is_session_active?: boolean;
          active_room_name?: string | null;
          active_schedule_id?: string | null;
          active_session_id?: string | null;
          created_at?: string;
        };
        Update: {
          name?: string;
          description?: string | null;
          course_id?: string | null;
          academic_period?: string | null;
          primary_teacher_id?: string | null;
          status?: string;
          color?: string;
          is_session_active?: boolean;
          active_room_name?: string | null;
          active_schedule_id?: string | null;
          active_session_id?: string | null;
        };
        Relationships: R;
      };
      classroom_group_members: {
        Row: {
          group_id: string;
          profile_id: string;
        };
        Insert: {
          group_id: string;
          profile_id: string;
        };
        Update: {
          group_id?: string;
          profile_id?: string;
        };
        Relationships: R;
      };
      classroom_folders: {
        Row: {
          id: string;
          company_id: string;
          cohort_id: string | null;
          name: string;
          color: string;
          icon: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          cohort_id?: string | null;
          name: string;
          color?: string;
          icon?: string;
          created_at?: string;
        };
        Update: {
          name?: string;
          cohort_id?: string | null;
          color?: string;
          icon?: string;
        };
        Relationships: R;
      };
      classroom_materials: {
        Row: {
          id: string;
          company_id: string;
          folder_id: string | null;
          cohort_id: string | null;
          course_id: string | null;
          author_id: string;
          title: string;
          description: string | null;
          material_type: "pdf" | "document" | "slides" | "worksheet" | "code" | "link" | "video";
          category: string | null;
          visibility: string;
          requires_acknowledgement: boolean;
          published_at: string | null;
          file_url: string | null;
          file_size_bytes: number;
          tags: string[];
          is_pinned: boolean;
          is_published: boolean;
          download_count: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          folder_id?: string | null;
          cohort_id?: string | null;
          course_id?: string | null;
          author_id: string;
          title: string;
          description?: string | null;
          material_type?: "pdf" | "document" | "slides" | "worksheet" | "code" | "link" | "video";
          category?: string | null;
          visibility?: string;
          requires_acknowledgement?: boolean;
          published_at?: string | null;
          file_url?: string | null;
          file_size_bytes?: number;
          tags?: string[];
          is_pinned?: boolean;
          is_published?: boolean;
          download_count?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          folder_id?: string | null;
          cohort_id?: string | null;
          course_id?: string | null;
          title?: string;
          description?: string | null;
          material_type?: "pdf" | "document" | "slides" | "worksheet" | "code" | "link" | "video";
          category?: string | null;
          visibility?: string;
          requires_acknowledgement?: boolean;
          published_at?: string | null;
          file_url?: string | null;
          file_size_bytes?: number;
          tags?: string[];
          is_pinned?: boolean;
          is_published?: boolean;
          download_count?: number;
          updated_at?: string;
        };
        Relationships: R;
      };
      class_document_versions: {
        Row: {
          id: string;
          document_id: string;
          version_number: number;
          file_url: string;
          file_name: string;
          file_size_bytes: number;
          mime_type: string | null;
          change_note: string | null;
          uploaded_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          document_id: string;
          version_number?: number;
          file_url: string;
          file_name: string;
          file_size_bytes?: number;
          mime_type?: string | null;
          change_note?: string | null;
          uploaded_by?: string | null;
          created_at?: string;
        };
        Update: {
          file_url?: string;
          file_name?: string;
          file_size_bytes?: number;
          mime_type?: string | null;
          change_note?: string | null;
        };
        Relationships: R;
      };
      class_document_acknowledgements: {
        Row: {
          id: string;
          document_id: string;
          student_id: string;
          company_id: string;
          acknowledged_at: string;
        };
        Insert: {
          id?: string;
          document_id: string;
          student_id: string;
          company_id: string;
          acknowledged_at?: string;
        };
        Update: {
          acknowledged_at?: string;
        };
        Relationships: R;
      };
      classroom_bookmarks: {
        Row: {
          id: string;
          student_id: string;
          document_id: string;
          company_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          student_id: string;
          document_id: string;
          company_id: string;
          created_at?: string;
        };
        Update: {
          document_id?: string;
        };
        Relationships: R;
      };
      classroom_polls: {
        Row: {
          id: string;
          company_id: string;
          cohort_id: string | null;
          session_id: string | null;
          creator_id: string;
          question: string;
          poll_type: string;
          options: Json;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          cohort_id?: string | null;
          session_id?: string | null;
          creator_id: string;
          question: string;
          poll_type?: string;
          options?: Json;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          is_active?: boolean;
          options?: Json;
        };
        Relationships: R;
      };
      classroom_poll_votes: {
        Row: {
          id: string;
          poll_id: string;
          student_id: string;
          selected_option: string;
          voted_at: string;
        };
        Insert: {
          id?: string;
          poll_id: string;
          student_id: string;
          selected_option: string;
          voted_at?: string;
        };
        Update: {
          selected_option?: string;
        };
        Relationships: R;
      };
      classroom_study_packs: {
        Row: {
          id: string;
          company_id: string;
          cohort_id: string | null;
          course_id: string | null;
          title: string;
          summary: string | null;
          concepts: Json;
          flashcards: Json;
          quiz_questions: Json;
          is_published: boolean;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          cohort_id?: string | null;
          course_id?: string | null;
          title: string;
          summary?: string | null;
          concepts?: Json;
          flashcards?: Json;
          quiz_questions?: Json;
          is_published?: boolean;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          cohort_id?: string | null;
          course_id?: string | null;
          title?: string;
          summary?: string | null;
          concepts?: Json;
          flashcards?: Json;
          quiz_questions?: Json;
          is_published?: boolean;
          updated_at?: string;
        };
        Relationships: R;
      };
      classroom_assignments: {
        Row: {
          id: string;
          company_id: string;
          cohort_id: string | null;
          course_id: string | null;
          author_id: string;
          title: string;
          description: string | null;
          due_date: string;
          max_points: number;
          submission_type: "file" | "link" | "file_or_link";
          attachments: Json;
          rubric: Json;
          is_published: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          cohort_id?: string | null;
          course_id?: string | null;
          author_id: string;
          title: string;
          description?: string | null;
          due_date: string;
          max_points?: number;
          submission_type?: "file" | "link" | "file_or_link";
          attachments?: Json;
          rubric?: Json;
          is_published?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          cohort_id?: string | null;
          course_id?: string | null;
          title?: string;
          description?: string | null;
          due_date?: string;
          max_points?: number;
          submission_type?: "file" | "link" | "file_or_link";
          attachments?: Json;
          rubric?: Json;
          is_published?: boolean;
          updated_at?: string;
        };
        Relationships: R;
      };
      classroom_assignment_submissions: {
        Row: {
          id: string;
          assignment_id: string;
          student_id: string;
          company_id: string;
          submission_text: string | null;
          file_url: string | null;
          repo_url: string | null;
          file_name: string | null;
          file_size_bytes: number;
          status: "submitted" | "graded" | "late" | "resubmit_requested";
          grade: number | null;
          feedback: string | null;
          graded_by: string | null;
          graded_at: string | null;
          submitted_at: string;
        };
        Insert: {
          id?: string;
          assignment_id: string;
          student_id: string;
          company_id: string;
          submission_text?: string | null;
          file_url?: string | null;
          repo_url?: string | null;
          file_name?: string | null;
          file_size_bytes?: number;
          status?: "submitted" | "graded" | "late" | "resubmit_requested";
          grade?: number | null;
          feedback?: string | null;
          graded_by?: string | null;
          graded_at?: string | null;
          submitted_at?: string;
        };
        Update: {
          submission_text?: string | null;
          file_url?: string | null;
          repo_url?: string | null;
          file_name?: string | null;
          file_size_bytes?: number;
          status?: "submitted" | "graded" | "late" | "resubmit_requested";
          grade?: number | null;
          feedback?: string | null;
          graded_by?: string | null;
          graded_at?: string | null;
        };
        Relationships: R;
      };
      classroom_channels: {
        Row: {
          id: string;
          company_id: string;
          cohort_id: string | null;
          name: string;
          display_name: string;
          description: string | null;
          icon: string;
          is_default: boolean;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          cohort_id?: string | null;
          name: string;
          display_name: string;
          description?: string | null;
          icon?: string;
          is_default?: boolean;
          created_by?: string | null;
          created_at?: string;
        };
        Update: {
          cohort_id?: string | null;
          name?: string;
          display_name?: string;
          description?: string | null;
          icon?: string;
          is_default?: boolean;
        };
        Relationships: R;
      };
      classroom_messages: {
        Row: {
          id: string;
          channel_id: string;
          company_id: string;
          user_id: string;
          content: string;
          attachments: Json;
          is_pinned: boolean;
          reply_to_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          channel_id: string;
          company_id: string;
          user_id: string;
          content: string;
          attachments?: Json;
          is_pinned?: boolean;
          reply_to_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          content?: string;
          attachments?: Json;
          is_pinned?: boolean;
          reply_to_id?: string | null;
          updated_at?: string;
        };
        Relationships: R;
      };
      exam_frameworks: {
        Row: {
          id: string;
          language: string;
          label: string;
          levels: Json;
          speaking_tasks: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          language: string;
          label: string;
          levels?: Json;
          speaking_tasks?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          language?: string;
          label?: string;
          levels?: Json;
          speaking_tasks?: Json;
          updated_at?: string;
        };
        Relationships: R;
      };
      ai_personas: {
        Row: {
          id: string;
          company_id: string;
          name: string;
          display_name: string | null;
          languages: string[];
          rive_variant: Json;
          voice: Json;
          personality_prompt: string;
          default_scene: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          name: string;
          display_name?: string | null;
          languages?: string[];
          rive_variant?: Json;
          voice?: Json;
          personality_prompt: string;
          default_scene?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          company_id?: string;
          name?: string;
          display_name?: string | null;
          languages?: string[];
          rive_variant?: Json;
          voice?: Json;
          personality_prompt?: string;
          default_scene?: string | null;
          is_active?: boolean;
          updated_at?: string;
        };
        Relationships: R;
      };
      practice_scenarios: {
        Row: {
          id: string;
          company_id: string;
          course_id: string | null;
          lesson_id: string | null;
          skill_pack: string;
          persona_id: string | null;
          title: string;
          goal: string;
          beats: Json;
          target_items: Json;
          level: string | null;
          exam_task: string | null;
          max_minutes: number;
          allowed_modes: TutorMode[];
          scene: string | null;
          visibility: TutorScenarioVisibility;
          style: TutorScenarioStyle;
          status: TutorScenarioStatus;
          created_by: string | null;
          created_at: string;
          updated_at: string;
          /** Absent until migration 20261125000101 is applied. */
          published_version?: number | null;
          archived_at?: string | null;
        };
        Insert: {
          published_version?: number | null;
          archived_at?: string | null;
          id?: string;
          company_id: string;
          course_id?: string | null;
          lesson_id?: string | null;
          skill_pack: string;
          persona_id?: string | null;
          title: string;
          goal: string;
          beats?: Json;
          target_items?: Json;
          level?: string | null;
          exam_task?: string | null;
          max_minutes?: number;
          allowed_modes?: TutorMode[];
          scene?: string | null;
          visibility?: TutorScenarioVisibility;
          style?: TutorScenarioStyle;
          status?: TutorScenarioStatus;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          published_version?: number | null;
          archived_at?: string | null;
          course_id?: string | null;
          lesson_id?: string | null;
          skill_pack?: string;
          persona_id?: string | null;
          title?: string;
          goal?: string;
          beats?: Json;
          target_items?: Json;
          level?: string | null;
          exam_task?: string | null;
          max_minutes?: number;
          allowed_modes?: TutorMode[];
          scene?: string | null;
          visibility?: TutorScenarioVisibility;
          style?: TutorScenarioStyle;
          status?: TutorScenarioStatus;
          updated_at?: string;
        };
        Relationships: R;
      };
      practice_scenario_versions: {
        Row: {
          id: string;
          scenario_id: string;
          version: number;
          snapshot: Json;
          created_by: string | null;
          created_at: string;
          note: string | null;
        };
        Insert: {
          id?: string;
          scenario_id: string;
          version: number;
          snapshot: Json;
          created_by?: string | null;
          created_at?: string;
          note?: string | null;
        };
        Update: {
          note?: string | null;
        };
        Relationships: R;
      };
      tutor_assignments: {
        Row: {
          id: string;
          company_id: string;
          scenario_id: string;
          group_id: string | null;
          due_at: string | null;
          assigned_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          scenario_id: string;
          group_id?: string | null;
          due_at?: string | null;
          assigned_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          group_id?: string | null;
          due_at?: string | null;
          assigned_by?: string | null;
          updated_at?: string;
        };
        Relationships: R;
      };
      tutor_sessions: {
        Row: {
          id: string;
          company_id: string;
          user_id: string;
          scenario_id: string | null;
          origin: TutorOrigin;
          lesson_id: string | null;
          assignment_id: string | null;
          mode: TutorMode;
          mode_changes: Json;
          started_at: string;
          ended_at: string | null;
          learner_speaking_ms: number;
          teacher_speaking_ms: number;
          status: TutorSessionStatus;
          shared_with_teacher: boolean;
          audio_path: string | null;
          consent_audio: boolean;
          created_at: string;
          updated_at: string;
          /** Pinned practice_scenario_versions.version. Absent until migration 20261125000101 is applied. */
          scenario_version?: number | null;
        };
        Insert: {
          scenario_version?: number | null;
          id?: string;
          company_id: string;
          user_id: string;
          scenario_id?: string | null;
          origin: TutorOrigin;
          lesson_id?: string | null;
          assignment_id?: string | null;
          mode: TutorMode;
          mode_changes?: Json;
          started_at?: string;
          ended_at?: string | null;
          learner_speaking_ms?: number;
          teacher_speaking_ms?: number;
          status?: TutorSessionStatus;
          shared_with_teacher?: boolean;
          audio_path?: string | null;
          consent_audio?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          scenario_version?: number | null;
          scenario_id?: string | null;
          mode?: TutorMode;
          mode_changes?: Json;
          ended_at?: string | null;
          learner_speaking_ms?: number;
          teacher_speaking_ms?: number;
          status?: TutorSessionStatus;
          shared_with_teacher?: boolean;
          audio_path?: string | null;
          consent_audio?: boolean;
          updated_at?: string;
        };
        Relationships: R;
      };
      tutor_turns: {
        Row: {
          id: number;
          session_id: string;
          idx: number;
          learner_text: string | null;
          learner_audio_ms: number | null;
          events: Json;
          latency_ms: number | null;
          contract_version: number | null;
          created_at: string;
        };
        Insert: {
          id?: number;
          session_id: string;
          idx: number;
          learner_text?: string | null;
          learner_audio_ms?: number | null;
          events?: Json;
          latency_ms?: number | null;
          contract_version?: number | null;
          created_at?: string;
        };
        Update: {
          learner_text?: string | null;
          learner_audio_ms?: number | null;
          events?: Json;
          latency_ms?: number | null;
        };
        Relationships: R;
      };
      tutor_reports: {
        Row: {
          session_id: string;
          scores: Json;
          strengths: Json;
          mistakes: Json;
          tone_stats: Json;
          next_scenario_id: string | null;
          created_at: string;
        };
        Insert: {
          session_id: string;
          scores?: Json;
          strengths?: Json;
          mistakes?: Json;
          tone_stats?: Json;
          next_scenario_id?: string | null;
          created_at?: string;
        };
        Update: {
          scores?: Json;
          strengths?: Json;
          mistakes?: Json;
          tone_stats?: Json;
          next_scenario_id?: string | null;
        };
        Relationships: R;
      };
      learner_language_profiles: {
        Row: {
          company_id: string;
          user_id: string;
          language: string;
          level_estimate: string | null;
          framework: string | null;
          can_do: Json;
          memory: Json;
          streak_days: number;
          last_practice_date: string | null;
          total_speaking_ms: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          company_id: string;
          user_id: string;
          language: string;
          level_estimate?: string | null;
          framework?: string | null;
          can_do?: Json;
          memory?: Json;
          streak_days?: number;
          last_practice_date?: string | null;
          total_speaking_ms?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          level_estimate?: string | null;
          framework?: string | null;
          can_do?: Json;
          memory?: Json;
          streak_days?: number;
          last_practice_date?: string | null;
          total_speaking_ms?: number;
          updated_at?: string;
        };
        Relationships: R;
      };
      vocab_items: {
        Row: {
          id: string;
          company_id: string;
          language: string;
          term: string;
          pron: string | null;
          meaning: string | null;
          level: string | null;
          audio_path: string | null;
          examples: Json;
          tags: string[];
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          language: string;
          term: string;
          pron?: string | null;
          meaning?: string | null;
          level?: string | null;
          audio_path?: string | null;
          examples?: Json;
          tags?: string[];
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          language?: string;
          term?: string;
          pron?: string | null;
          meaning?: string | null;
          level?: string | null;
          audio_path?: string | null;
          examples?: Json;
          tags?: string[];
          updated_at?: string;
        };
        Relationships: R;
      };
      learner_vocab: {
        Row: {
          user_id: string;
          vocab_id: string;
          company_id: string;
          due_at: string;
          interval_days: number;
          ease: number;
          reps: number;
          lapses: number;
          source: TutorVocabSource;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          vocab_id: string;
          company_id: string;
          due_at?: string;
          interval_days?: number;
          ease?: number;
          reps?: number;
          lapses?: number;
          source: TutorVocabSource;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          due_at?: string;
          interval_days?: number;
          ease?: number;
          reps?: number;
          lapses?: number;
          source?: TutorVocabSource;
          updated_at?: string;
        };
        Relationships: R;
      };
      tutor_settings: {
        Row: {
          company_id: string;
          practice_room_enabled: boolean;
          free_practice_minutes_per_month: number;
          allowed_modes: TutorMode[];
          enabled_persona_ids: string[] | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          company_id: string;
          practice_room_enabled?: boolean;
          free_practice_minutes_per_month?: number;
          allowed_modes?: TutorMode[];
          enabled_persona_ids?: string[] | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          practice_room_enabled?: boolean;
          free_practice_minutes_per_month?: number;
          allowed_modes?: TutorMode[];
          enabled_persona_ids?: string[] | null;
          updated_at?: string;
        };
        Relationships: R;
      };
      ai_usage_ledger: {
        Row: {
          id: number;
          company_id: string;
          user_id: string | null;
          session_id: string | null;
          model: string;
          kind: TutorUsageKind;
          units: number;
          unit: string;
          est_cost_usd: number | null;
          created_at: string;
        };
        Insert: {
          id?: number;
          company_id: string;
          user_id?: string | null;
          session_id?: string | null;
          model: string;
          kind: TutorUsageKind;
          units: number;
          unit: string;
          est_cost_usd?: number | null;
          created_at?: string;
        };
        Update: Record<string, never>;
        Relationships: R;
      };
      tenant_sites: {
        Row: {
          company_id: string;
          site_engine: "legacy" | "builder";
          template_id: string;
          theme: Json;
          header_config: Json;
          footer_config: Json;
          contact_info: Json;
          seo_defaults: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          company_id: string;
          site_engine?: "legacy" | "builder";
          template_id?: string;
          theme?: Json;
          header_config?: Json;
          footer_config?: Json;
          contact_info?: Json;
          seo_defaults?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          site_engine?: "legacy" | "builder";
          template_id?: string;
          theme?: Json;
          header_config?: Json;
          footer_config?: Json;
          contact_info?: Json;
          seo_defaults?: Json;
          updated_at?: string;
        };
        Relationships: R;
      };
      tenant_pages: {
        Row: {
          id: string;
          company_id: string;
          slug: string;
          title: string;
          page_type: "home" | "courses" | "about" | "contact" | "custom";
          status: "draft" | "published";
          draft_data: Json;
          published_data: Json | null;
          seo_title: string | null;
          seo_description: string | null;
          show_in_nav: boolean;
          nav_order: number;
          published_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          slug: string;
          title: string;
          page_type?: "home" | "courses" | "about" | "contact" | "custom";
          status?: "draft" | "published";
          draft_data?: Json;
          published_data?: Json | null;
          seo_title?: string | null;
          seo_description?: string | null;
          show_in_nav?: boolean;
          nav_order?: number;
          published_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          slug?: string;
          title?: string;
          page_type?: "home" | "courses" | "about" | "contact" | "custom";
          status?: "draft" | "published";
          draft_data?: Json;
          published_data?: Json | null;
          seo_title?: string | null;
          seo_description?: string | null;
          show_in_nav?: boolean;
          nav_order?: number;
          published_at?: string | null;
          updated_at?: string;
        };
        Relationships: R;
      };
      tenant_contact_submissions: {
        Row: {
          id: string;
          company_id: string;
          name: string;
          email: string;
          phone: string | null;
          subject: string | null;
          message: string;
          status: "new" | "read" | "replied" | "archived";
          created_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          name: string;
          email: string;
          phone?: string | null;
          subject?: string | null;
          message: string;
          status?: "new" | "read" | "replied" | "archived";
          created_at?: string;
        };
        Update: {
          status?: "new" | "read" | "replied" | "archived";
        };
        Relationships: R;
      };
      platform_reviews: {
        Row: {
          id: string;
          user_id: string;
          company_id: string | null;
          author_name: string;
          author_role: string | null;
          rating: number;
          comment: string;
          status: "published" | "hidden";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          company_id?: string | null;
          author_name: string;
          author_role?: string | null;
          rating: number;
          comment: string;
          status?: "published" | "hidden";
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          author_name?: string;
          author_role?: string | null;
          rating?: number;
          comment?: string;
          status?: "published" | "hidden";
          updated_at?: string;
        };
        Relationships: R;
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

// Convenience row types
export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type Company = Database["public"]["Tables"]["companies"]["Row"];
export type Course = Database["public"]["Tables"]["courses"]["Row"];
export type Module = Database["public"]["Tables"]["modules"]["Row"];
export type Lesson = Database["public"]["Tables"]["lessons"]["Row"];
export type ContentBlock = Database["public"]["Tables"]["content_blocks"]["Row"];
export type Enrollment = Database["public"]["Tables"]["enrollments"]["Row"];
export type LessonProgress = Database["public"]["Tables"]["lesson_progress"]["Row"];
export type MediaAsset = Database["public"]["Tables"]["media_assets"]["Row"];
export type PageMediaSlot = Database["public"]["Tables"]["page_media_slots"]["Row"];
export type BlogPost = Database["public"]["Tables"]["blog_posts"]["Row"];
export type LiveSessionService = Database["public"]["Tables"]["live_session_services"]["Row"];
export type InstructorAvailabilityRule = Database["public"]["Tables"]["instructor_availability_rules"]["Row"];
export type InstructorAvailabilityException = Database["public"]["Tables"]["instructor_availability_exceptions"]["Row"];
export type LiveSessionBooking = Database["public"]["Tables"]["live_session_bookings"]["Row"];
export type ZoomMeeting = Database["public"]["Tables"]["zoom_meetings"]["Row"];
export type LiveSessionEvent = Database["public"]["Tables"]["live_session_events"]["Row"];
export type LiveSessionAttendance = Database["public"]["Tables"]["live_session_attendance"]["Row"];
export type PracticeExerciseSubmission = Database["public"]["Tables"]["practice_exercise_submissions"]["Row"];
export type PracticeExerciseFile = Database["public"]["Tables"]["practice_exercise_files"]["Row"];
export type PracticeExerciseScore = Database["public"]["Tables"]["practice_exercise_scores"]["Row"];
export type PracticeExerciseReview = Database["public"]["Tables"]["practice_exercise_reviews"]["Row"];
export type Order = Database["public"]["Tables"]["orders"]["Row"];
export type Certificate = Database["public"]["Tables"]["certificates"]["Row"];
export type Review = Database["public"]["Tables"]["reviews"]["Row"];
export type Notification = Database["public"]["Tables"]["notifications"]["Row"];
export type Discussion = Database["public"]["Tables"]["discussions"]["Row"];
export type Coupon = Database["public"]["Tables"]["coupons"]["Row"];
export type Referral = Database["public"]["Tables"]["referrals"]["Row"];
export type SiteAsset = Database["public"]["Tables"]["site_assets"]["Row"];
export type ExamFramework = Database["public"]["Tables"]["exam_frameworks"]["Row"];
export type AiPersona = Database["public"]["Tables"]["ai_personas"]["Row"];
export type PracticeScenario = Database["public"]["Tables"]["practice_scenarios"]["Row"];
export type TutorAssignment = Database["public"]["Tables"]["tutor_assignments"]["Row"];
export type TutorSession = Database["public"]["Tables"]["tutor_sessions"]["Row"];
export type TutorTurn = Database["public"]["Tables"]["tutor_turns"]["Row"];
export type TutorReport = Database["public"]["Tables"]["tutor_reports"]["Row"];
export type LearnerLanguageProfile = Database["public"]["Tables"]["learner_language_profiles"]["Row"];
export type VocabItem = Database["public"]["Tables"]["vocab_items"]["Row"];
export type LearnerVocab = Database["public"]["Tables"]["learner_vocab"]["Row"];
export type TutorSettings = Database["public"]["Tables"]["tutor_settings"]["Row"];
export type AiUsageLedgerEntry = Database["public"]["Tables"]["ai_usage_ledger"]["Row"];
