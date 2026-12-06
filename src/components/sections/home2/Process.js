import Link from "next/link";
import { UserPlus, Search, Play, GraduationCap } from "lucide-react";

export default function Process() {
    const steps = [
        {
            num: "01",
            title: "Create Your Account",
            desc: "Sign up free in under a minute — join as a learner or launch your own academy.",
            icon: <UserPlus size={26} />,
            link: "/sign-up"
        },
        {
            num: "02",
            title: "Pick a Course or Academy",
            desc: "Explore the Public Courses Directory or visit any independent academy directly.",
            icon: <Search size={26} />,
            link: "/courses"
        },
        {
            num: "03",
            title: "Learn & Practice",
            desc: "Complete structured lessons, join live classes, and practice with your AI Tutor.",
            icon: <Play size={26} />,
            link: "/courses"
        },
        {
            num: "04",
            title: "Earn Verified Credentials",
            desc: "Finish assessments and receive a publicly verifiable digital certificate.",
            icon: <GraduationCap size={26} />,
            link: "/dashboard"
        }
    ];

    return (
        <section className="working-process-one" style={{ padding: "96px 0", background: "#f8fafc" }}>
            <div className="working-process-one__pattern"
                style={{ backgroundImage: 'url(/assets/images/pattern/working-process-v1-pattern.jpg)' }} ></div>
            <div className="container">
                <div className="shape1"><img src="/assets/images/shapes/working-process-v1-shape1.png" alt=""/></div>
                <div className="sec-title center text-center tg-heading-subheading animation-style2">
                    <div className="sec-title__tagline">
                        <div className="line"></div>
                        <div className="text tg-element-title">
                            <h4>How It Works</h4>
                        </div>
                    </div>
                    <h2 className="sec-title__title tg-element-title">Getting Started Is <span>Simple</span></h2>
                </div>

                <div className="row gutter-y-30">
                    {steps.map((step, idx) => (
                        <div key={idx} className="col-xl-3 col-lg-6 col-md-6 wow fadeInUp" data-wow-delay={`${idx * 120}ms`}>
                            <div className="working-process-one__single" style={{
                                height: "100%",
                                padding: "32px 26px",
                                background: "#fff",
                                borderRadius: "16px",
                                border: "1px solid #e2e8f0",
                                position: "relative",
                                transition: "all 0.25s ease"
                            }}>
                                <div className="icon" style={{
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    width: "60px",
                                    height: "60px",
                                    background: "rgba(7, 91, 235,0.08)",
                                    color: "var(--color-brand-text)",
                                    borderRadius: "12px",
                                    marginBottom: "22px",
                                    position: "relative"
                                }}>
                                    <div className="count-box" style={{
                                        position: "absolute",
                                        top: "-8px",
                                        right: "-8px",
                                        width: "26px",
                                        height: "26px",
                                        background: "var(--color-ink)",
                                        color: "#fff",
                                        borderRadius: "6px",
                                        fontSize: "11px",
                                        fontWeight: "800",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        border: "2px solid #fff"
                                    }}>{step.num}</div>
                                    {step.icon}
                                </div>

                                <div className="content-box">
                                    <h3 style={{ fontSize: "18px", fontWeight: "800", color: "var(--color-ink)", marginBottom: "10px" }}>
                                        <Link href={step.link} style={{ color: "inherit", textDecoration: "none" }}>{step.title}</Link>
                                    </h3>
                                    <p style={{ fontSize: "14px", color: "#556070", lineHeight: "1.6", margin: 0 }}>{step.desc}</p>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
