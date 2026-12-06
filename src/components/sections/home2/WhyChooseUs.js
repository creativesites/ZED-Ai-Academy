import { Globe, Zap, Users, Award } from "lucide-react";

export default function WhyChooseUs() {
    return (
        <section className="why-choose-two">
            <div className="why-choose-two__bg"
                style={{ backgroundImage: 'url(/images/ali.jpg)' }} >
                <div className="shape3 float-bob-x"><img src="/assets/images/shapes/why-choose-v2-shape3.png" alt=""/></div>
            </div>
            <div className="shape1"><img src="/assets/images/shapes/why-choose-v2-shape1.png" alt=""/></div>
            <div className="container">
                <div className="why-choose-two__content">
                    <div className="sec-title tg-heading-subheading animation-style2">
                        <div className="sec-title__tagline">
                            <div className="line"></div>
                            <div className="text tg-element-title">
                                <h4>Why CS Learn</h4>
                            </div>
                            <div className="icon">
                                <Award className="text-brand-text" size={20} />
                            </div>
                        </div>
                        <h2 className="sec-title__title tg-element-title">Built for Real Teaching <br/>
                            &amp; <span>Practical Outcomes</span>
                        </h2>
                    </div>

                    <div className="why-choose-two__content-text">
                        <p>Whether you are launching your first independent academy or enrolling in a hands-on course,
                            CS Learn brings site building, curriculum delivery, live classrooms, and AI practice together in one place.</p>
                    </div>

                    <div className="why-choose-two__content-bottom">
                        <div className="shape2 float-bob-x"><img src="/assets/images/shapes/why-choose-v2-shape2.png" alt=""/></div>

                        <div className="why-choose-two__content-bottom-content wow fadeInRight" data-wow-delay="0ms"
                            data-wow-duration="1500ms">
                            <div className="why-choose-two__pattern2"
                                style={{ backgroundImage: 'url(/assets/images/pattern/why-choose-v2-pattern2.png)' }} ></div>
                            <ul>
                                <li className="why-choose-two__single">
                                    <div className="why-choose-two__single-top">
                                        <div className="icon" style={{ background: 'rgba(7, 91, 235,0.1)', color: "var(--color-brand-text)", display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                            <Globe size={24} />
                                        </div>
                                        <div className="title">
                                            <h4>Independent <br/>Academy Sites</h4>
                                        </div>
                                    </div>
                                    <div className="text-box">
                                        <p>Every academy controls its own branding, multi-page site, and catalog</p>
                                    </div>
                                </li>

                                <li className="why-choose-two__single">
                                    <div className="why-choose-two__single-top">
                                        <div className="icon" style={{ background: 'rgba(7, 91, 235,0.1)', color: "var(--color-brand-text)", display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                            <Zap size={24} />
                                        </div>
                                        <div className="title">
                                            <h4>Free to Launch <br/>Today</h4>
                                        </div>
                                    </div>
                                    <div className="text-box">
                                        <p>Start your academy right away with zero upfront subscription fees</p>
                                    </div>
                                </li>
                            </ul>

                            <ul>
                                <li className="why-choose-two__single">
                                    <div className="why-choose-two__single-top">
                                        <div className="icon" style={{ background: 'rgba(7, 91, 235,0.1)', color: "var(--color-brand-text)", display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                            <Users size={24} />
                                        </div>
                                        <div className="title">
                                            <h4>Live Classrooms <br/>&amp; AI Practice</h4>
                                        </div>
                                    </div>
                                    <div className="text-box">
                                        <p>Combine real instructors with interactive AI-guided study sessions</p>
                                    </div>
                                </li>

                                <li className="why-choose-two__single">
                                    <div className="why-choose-two__single-top">
                                        <div className="icon" style={{ background: 'rgba(7, 91, 235,0.1)', color: "var(--color-brand-text)", display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                            <Award size={24} />
                                        </div>
                                        <div className="title">
                                            <h4>Verified <br/>Certificates</h4>
                                        </div>
                                    </div>
                                    <div className="text-box">
                                        <p>Shareable completion credentials backed by public verification URLs</p>
                                    </div>
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
