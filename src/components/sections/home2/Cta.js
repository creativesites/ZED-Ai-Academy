import Link from "next/link";
import { getResolvedPageMediaSlot } from "@/lib/page-media";
import { Building2 } from "lucide-react";

export default async function Cta() {
    const { url: ctaImg, altText } = await getResolvedPageMediaSlot(
        "home",
        "cta_primary",
        "/images/118620.jpg"
    );

    return (
        <section className="cta-one">
            <div className="container">
                <div className="cta-one__inner" style={{ overflow: 'hidden' }}>
                    <div className="cta-one__img wow fadeInRight" data-wow-delay="0ms" data-wow-duration="1500ms" style={{ maxWidth: '450px', right: '50px', bottom: '0' }}>
                        <img
                            src={ctaImg || "/images/118620.jpg"}
                            alt={altText || "Build your academy on CS Learn"}
                            style={{ width: '100%', height: 'auto', display: 'block', objectFit: 'contain' }}
                        />
                    </div>
                    <div className="cta-one__pattern"><img src="/assets/images/pattern/cta-v1-pattern.png" alt=""/></div>
                    <div className="shape1 float-bob-x"><img src="/assets/images/shapes/cta-v1-shape1.png" alt=""/></div>
                    <div className="shape2"><img src="/assets/images/shapes/cta-v1-shape2.png" alt=""/></div>
                    <div className="shape3"><img src="/assets/images/shapes/cta-v1-shape3.png" alt=""/></div>
                    <div className="cta-one__content">
                        <div className="sec-title__tagline" style={{ marginBottom: "15px" }}>
                             <div className="text" style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                                 <Building2 className="text-brand-text" size={18} />
                                 <h4 style={{ margin: 0, fontSize: "12px", fontWeight: "800", textTransform: "uppercase", letterSpacing: "0.1em", color: "var(--color-brand-text)" }}>Free for Educators &amp; Teams</h4>
                             </div>
                        </div>
                        <h2>Launch Your Branded <br/> <span>Academy Free Today</span></h2>
                        <p>Create your multi-page academy website, invite teachers and students, <br/>
                            host live classes, and publish courses with zero setup fees.</p>
                        <div className="btn-box">
                            <Link className="thm-btn" href="/launch-your-academy">Create Your Academy
                                <i className="icon-right-arrow21"></i>
                                <span className="hover-btn hover-bx"></span>
                                <span className="hover-btn hover-bx2"></span>
                                <span className="hover-btn hover-bx3"></span>
                                <span className="hover-btn hover-bx4"></span>
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    )
}
