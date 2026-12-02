import Link from "next/link";
import { getResolvedPageMediaSlot } from "@/lib/page-media";

export default async function Banner() {
    const { url: bannerImg, altText } = await getResolvedPageMediaSlot(
        "home",
        "banner_primary",
        "https://images.unsplash.com/photo-1604933762021-54a5858c9832?w=1200&q=80&auto=format&fit=crop"
    );

    return (
        <>
        <section className="banner-two">
            <div className="banner-two__img1 float-bob-y" style={{ height: '100%', top: '40px' }}>
                <div className="inner" style={{ height: '90%' }}>
                    <img src={bannerImg} alt={altText || "Professional learning to use AI tools"} style={{ height: '100%', width: '100%', objectFit: 'cover' }} />
                </div>
            </div>
            <div className="banner-two__img2 float-bob-x"><img src="assets/images/banner/banner-v2-img2.png" alt=""/></div>
            <div className="shape1 float-bob-y"><img src="assets/images/shapes/banner-v2-shape1.png" alt=""/></div>
            <div className="shape2"><img src="assets/images/shapes/banner-v2-shape2.png" alt=""/></div>
            <div className="container clearfix">
                <div className="banner-two__content">
                    <div className="banner-two__content-top wow fadeInLeft" data-wow-delay="0ms" data-wow-duration="1500ms">
                        <div className="title-box">
                            <h2>LAUNCH YOUR OWN <br/> <span>AI ACADEMY</span></h2>
                        </div>
                    </div>

                    <div className="banner-two__content-bottom wow fadeInRight" data-wow-delay="0ms"
                        data-wow-duration="1500ms">
                        <div className="text-box">
                            <p>Create and teach courses under your own brand, with an AI tutor in every lesson, live
                                classes and certificates. Or train your whole team on practical AI with ready-made courses.
                                Free while we launch.</p>
                        </div>

                        <div className="banner-two__tab-box">
                            <div className="btn-box" style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', marginTop: '30px' }}>
                                <Link className="thm-btn" href="/launch-your-academy">
                                    Launch your academy
                                    <i className="icon-right-arrow21"></i>
                                    <span className="hover-btn hover-bx"></span>
                                    <span className="hover-btn hover-bx2"></span>
                                    <span className="hover-btn hover-bx3"></span>
                                    <span className="hover-btn hover-bx4"></span>
                                </Link>
                                <Link className="thm-btn" href="/academies?intent=team" style={{ background: 'transparent', border: '2px solid currentColor' }}>
                                    Train your team
                                    <i className="icon-right-arrow21"></i>
                                    <span className="hover-btn hover-bx"></span>
                                    <span className="hover-btn hover-bx2"></span>
                                    <span className="hover-btn hover-bx3"></span>
                                    <span className="hover-btn hover-bx4"></span>
                                </Link>
                            </div>
                            <p style={{ marginTop: '18px', fontSize: '14px' }}>
                                Here to learn? <Link href="/courses" style={{ fontWeight: 700, textDecoration: 'underline' }}>Browse courses</Link>
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </section>
        </>
    )
}
