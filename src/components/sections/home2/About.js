import Link from "next/link";
import { Target } from "lucide-react";
import { getResolvedPageMediaSlots } from "@/lib/page-media";
import { BrandLogo } from "@/components/shared/brand-logo";
import { createServiceClient } from "@/lib/supabase/server";

export default async function About() {
    const supabase = createServiceClient();
    const [slots, { count: academyCount }] = await Promise.all([
        getResolvedPageMediaSlots("home"),
        supabase.from("companies").select("*", { count: "exact", head: true }).eq("status", "active"),
    ]);
    const primary = slots.find((slot) => slot.slot_key === "about_primary");
    const secondary = slots.find((slot) => slot.slot_key === "about_secondary");

    return (
        <section className="about-two">
            <div className="shape5"><img src="/assets/images/shapes/about-v2-shape5.png" alt=""/></div>
            <div className="container">
                <div className="row">
                    <div className="col-xl-6">
                        <div className="about-two__img">
                            <div className="shape2 float-bob-x"><img src="/assets/images/shapes/about-v2-shape2.png" alt=""/></div>
                            <div className="shape3 float-bob-y"><img src="/assets/images/shapes/about-v2-shape3.png" alt=""/></div>
                            <div className="shape4 float-bob-y"><img src="/assets/images/shapes/about-v2-shape4.png" alt=""/></div>
                            <div className="about-two__img1">
                                <div className="inner reveal">
                                    <img
                                        src={primary?.resolved_url || "/images/emmanuel-ikwuegbu-81fRHbVliQI-unsplash.jpg"}
                                        alt={primary?.resolved_alt_text || "Learners building practical skills on CS Learn"}
                                    />
                                </div>
                                <div className="about-two__counter">
                                    <div className="shape1"><img src="/assets/images/shapes/about-v2-shape1.png" alt=""/></div>
                                    <div className="count-text-box count-box">
                                        <h2>{academyCount || 1}</h2>
                                    </div>
                                    <p>Active <br/>{(academyCount || 1) === 1 ? "Academy" : "Academies"}</p>
                                </div>
                            </div>

                            <div className="about-two__img2 reveal">
                                <img
                                    src={secondary?.resolved_url || "/images/african-american-woman-working-late-night-on-laptop-picture-id1300822118.jpg"}
                                    alt={secondary?.resolved_alt_text || "Modern online learning across Africa"}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="col-xl-6">
                        <div className="about-two__content">
                            <div className="sec-title tg-heading-subheading animation-style2">
                                <div className="sec-title__tagline">
                                    <div className="line"></div>
                                    <div className="text tg-element-title">
                                        <h4>About CS Learn</h4>
                                    </div>
                                    <div className="icon">
                                        <Target className="text-brand-text" size={20} />
                                    </div>
                                </div>
                                <h2 className="sec-title__title tg-element-title">Built for Modern <br/>
                                    <span>Academies &amp; Learners</span>
                                </h2>
                            </div>

                            <div className="about-two__content-text1">
                                <p>CS Learn gives educators, schools, and training organizations everything needed to run a serious online academy — without wrestling with complex software. Learners discover practical courses, practice interactively with AI tutors, and graduate with verifiable credentials.</p>
                            </div>

                            <div className="about-two__content-text2">
                                <div className="row">
                                    <div className="col-xl-6 col-lg-6 col-md-6">
                                        <ul className="about-two__content-text2-list">
                                            <li><p><span className="icon-check1"></span> Custom Multi-Page Academy Sites</p></li>
                                            <li><p><span className="icon-check1"></span> Live Classrooms &amp; Assignments</p></li>
                                        </ul>
                                    </div>
                                    <div className="col-xl-6 col-lg-6 col-md-6">
                                        <ul className="about-two__content-text2-list">
                                            <li><p><span className="icon-check1"></span> AI Tutor &amp; Interactive Practice</p></li>
                                            <li><p><span className="icon-check1"></span> Verifiable Digital Certificates</p></li>
                                        </ul>
                                    </div>
                                </div>
                            </div>

                            <div className="about-two__content-bottom">
                                <div className="btn-box">
                                    <Link className="thm-btn" href="/about">Read Our Story
                                        <i className="icon-right-arrow21"></i>
                                        <span className="hover-btn hover-bx"></span>
                                        <span className="hover-btn hover-bx2"></span>
                                        <span className="hover-btn hover-bx3"></span>
                                        <span className="hover-btn hover-bx4"></span>
                                    </Link>
                                </div>

                                <div className="author-info">
                                    <div className="img-box">
                                        <BrandLogo variant="emblem" className="h-auto w-full" />
                                    </div>
                                    <div className="text-box">
                                        <h3>CreativeSites Learn</h3>
                                        <p>LUSAKA, ZAMBIA</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
