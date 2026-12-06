import { MessageSquare, LayoutTemplate, Award, Video } from "lucide-react";
import Link from "next/link";

export default function LearningExperience() {
    const features = [
        {
            title: "Visual Multi-Page Academy Sites",
            desc: "Every academy gets its own customizable website with drag-and-drop templates, Home, Courses, About, Contact, and unlimited custom pages.",
            icon: <LayoutTemplate size={28} />,
            color: "var(--color-brand-text)"
        },
        {
            title: "Built-In AI Tutor & Practice Studio",
            desc: "Give learners 24/7 lesson-aware guidance, interactive speaking and prompt drills, and personalized feedback inside every course.",
            icon: <MessageSquare size={28} />,
            color: "var(--color-ink)"
        },
        {
            title: "Live Classrooms & Cohorts",
            desc: "Schedule recurring classes, host live video sessions, manage assignments, study materials, attendance, and gradebooks in one workspace.",
            icon: <Video size={28} />,
            color: "var(--color-brand-text)"
        },
        {
            title: "Verifiable Digital Certificates",
            desc: "Issue shareable completion certificates with unique public verification links so learners can prove their skills to employers.",
            icon: <Award size={28} />,
            color: "var(--color-ink)"
        }
    ];

    return (
        <section className="learning-experience" style={{ padding: "96px 0", background: "#fff" }}>
            <div className="container">
                <div className="row align-items-center">
                    <div className="col-xl-5">
                        <div className="sec-title tg-heading-subheading animation-style2">
                            <div className="sec-title__tagline">
                                <div className="line"></div>
                                <div className="text tg-element-title">
                                    <h4>The Platform</h4>
                                </div>
                            </div>
                            <h2 className="sec-title__title tg-element-title">Everything You Need <br/> <span>To Teach &amp; Learn</span></h2>
                        </div>
                        <p className="mt-3" style={{ fontSize: "16px", color: "#556070", lineHeight: "1.7" }}>
                            CS Learn combines a visual academy website builder, structured course studio,
                            live classrooms, and AI-guided practice into one cohesive platform.
                        </p>
                        <div className="mt-4">
                            <Link href="/launch-your-academy" className="thm-btn">
                                Launch Your Academy Free
                                <i className="icon-right-arrow21"></i>
                                <span className="hover-btn hover-bx"></span>
                                <span className="hover-btn hover-bx2"></span>
                                <span className="hover-btn hover-bx3"></span>
                                <span className="hover-btn hover-bx4"></span>
                            </Link>
                        </div>
                    </div>
                    <div className="col-xl-7">
                        <div className="row gutter-y-30">
                            {features.map((f, idx) => (
                                <div key={idx} className="col-md-6 wow fadeInRight" data-wow-delay={`${idx * 100}ms`}>
                                    <div className="experience-card" style={{
                                        padding: "32px 28px",
                                        borderRadius: "16px",
                                        background: idx % 2 === 0 ? "#f8fafc" : "#fff",
                                        border: "1px solid #e2e8f0",
                                        height: "100%",
                                        transition: "all 0.25s ease"
                                    }}>
                                        <div className="experience-card__icon" style={{
                                            color: f.color,
                                            marginBottom: "18px",
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "center",
                                            width: "52px",
                                            height: "52px",
                                            borderRadius: "12px",
                                            background: idx % 2 === 0 ? "#fff" : "#f1f5f9"
                                        }}>
                                            {f.icon}
                                        </div>
                                        <h3 style={{ fontSize: "18px", fontWeight: "800", color: "var(--color-ink)", marginBottom: "10px" }}>{f.title}</h3>
                                        <p style={{ fontSize: "14px", color: "#556070", lineHeight: "1.6", margin: 0 }}>{f.desc}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
