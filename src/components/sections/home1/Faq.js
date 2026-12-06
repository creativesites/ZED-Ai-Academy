'use client'
import { useState } from 'react'
import { HelpCircle } from "lucide-react";

const faqs = [
    {
        q: "Is it really free to launch an academy on CS Learn?",
        a: "Yes. Creating your own academy, customizing your multi-page website, inviting teachers and students, hosting live classrooms, and publishing courses is free right now.",
    },
    {
        q: "How do learners discover courses across different academies?",
        a: "Visit our Public Courses Directory to browse every course that academies have chosen to list publicly. You can filter by academy, category, or skill level and enroll directly.",
    },
    {
        q: "Can each academy customize its own website and branding?",
        a: "Yes. Every academy has access to a visual drag-and-drop Site Builder with 8 distinct multi-page starter templates, custom colors and logos, Home, Courses, About, Contact, and unlimited custom pages.",
    },
    {
        q: "Do students receive verified certificates when finishing a course?",
        a: "Yes. Completing a course unlocks a digital certificate with a unique public verification link that learners can share with employers or institutions.",
    },
]

export default function Faq() {
    const [activeIndex, setActiveIndex] = useState(0)

    return (
        <section className="faq-one">
            <div className="shape1 float-bob-x"><img src="/brand/cs-learn-emblem.png" style={{width:'24rem', opacity: '0.08', marginTop: '5rem'}} alt=""/></div>
            <div className="container">
                <div className="row">
                    <div className="col-xl-6">
                        <div className="faq-one__content">
                            <div className="faq-one__content-faq">
                                <div className="sec-title tg-heading-subheading animation-style2">
                                    <div className="sec-title__tagline">
                                        <div className="line"></div>
                                        <div className="text tg-element-title">
                                            <h4>Common Questions</h4>
                                        </div>
                                        <div className="icon">
                                            <HelpCircle className="text-brand-text" size={20} />
                                        </div>
                                    </div>
                                    <h2 className="sec-title__title tg-element-title">Frequently Asked <br/>
                                        <span>Questions</span> </h2>
                                </div>

                                <div className="accrodion-grp faq-one-accrodion" data-grp-name="faq-one-accrodion-1">
                                    {faqs.map((faq, idx) => (
                                        <div
                                            key={idx}
                                            className={activeIndex === idx ? "accrodion active" : "accrodion"}
                                            onClick={() => setActiveIndex(activeIndex === idx ? -1 : idx)}
                                        >
                                            <div className="accrodion-title">
                                                <h4>{faq.q}</h4>
                                            </div>
                                            <div className="accrodion-content">
                                                <div className="inner">
                                                    <p>{faq.a}</p>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="col-xl-6">
                        <div className="faq-one__img">
                            <div className="faq-one__img-box">
                                <img src="/images/pngtree-native-african-black-man-using-smart-phone-fashion-arab-muslim-photo-image_42278090.jpg" alt="Learner using CS Learn on mobile"/>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    )
}
