'use client'
import { useState, useEffect } from "react";
import Link from "next/link"
import { useAuth } from "@clerk/nextjs"
import { SignInButton, SignUpButton, UserButton, OrganizationSwitcher } from "@clerk/nextjs"
import Menu from "../Menu"
import MobileMenu from "../MobileMenu"
import { LaunchAcademyCTA } from "@/components/layout/LaunchAcademyCTA"
import { ChooseAcademyDropdown } from "@/components/layout/ChooseAcademyDropdown"
import { Menu as MenuIcon } from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo"

function AuthButtons({ notificationBell }) {
    const { isSignedIn, isLoaded } = useAuth()

    if (!isLoaded) return null

    if (isSignedIn) {
        return (
            <div className="flex items-center gap-3 mx-3 md:mx-5">
                <LaunchAcademyCTA className="hidden md:flex" />
                <ChooseAcademyDropdown />
                {notificationBell}
                <div className="h-10 w-10 rounded-full ring-2 ring-slate-100 overflow-hidden flex items-center justify-center shrink-0">
                   <UserButton afterSignOutUrl="/" />
                </div>
            </div>
        )
    }

    return (
        <div className="flex items-center gap-1.5 md:gap-3 ml-2 md:ml-6">
            <SignInButton mode="redirect">
                <button className="sign-in-btn text-[10px] md:text-xs px-3 md:px-6 py-1.5 md:py-1">
                Sign In
                </button>
            </SignInButton>
            <SignUpButton mode="redirect">
                <button className="sign-up-btn text-[10px] md:text-xs px-3 md:px-6 py-1.5 md:py-1 whitespace-nowrap">
                <span className="hidden xs:inline">Start Free</span>
                <span className="xs:hidden">Join</span>
                </button>
            </SignUpButton>
        </div>
    )
}

export default function Header2({ scroll, handlePopup, handleSidebar, handleMobileMenu, notificationBell }) {
    const TopBar = () => (
        <div className="main-header-two__top py-3">
            <div className="main-header-two__top-inner">
                <div className="main-header-two__top-left">
                    <div className="header-contact-style2">
                        <ul className="flex items-center gap-8">
                            <li className="flex items-center gap-2">
                                <div className="h-8 w-8 rounded-lg bg-slate-50 flex items-center justify-center">
                                    <span className="icon-email text-brand-text"></span>
                                </div>
                                <div className="text-box">
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none mb-1">Email Us</p>
                                    <Link href="mailto:creativesites263@gmail.com" className="text-xs font-bold text-ink hover:text-brand-text">creativesites263@gmail.com</Link>
                                </div>
                            </li>
                            <li className="flex items-center gap-2">
                                <div className="h-8 w-8 rounded-lg bg-slate-50 flex items-center justify-center">
                                    <span className="icon-phone2 text-brand-text"></span>
                                </div>
                                <div className="text-box">
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none mb-1">Admissions</p>
                                    <Link href="tel:+260979046745" className="text-xs font-bold text-ink hover:text-brand-text">0979 046 745</Link>
                                </div>
                            </li>
                        </ul>
                    </div>
                </div>
                <div className="main-header-two__top-right">
                    <div className="flex items-center gap-4">
                        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Learn • Practice • Build • Grow</p>
                        <div className="h-1 w-1 rounded-full bg-brand" />
                        <ul className="flex gap-4">
                            <li><Link href="https://x.com/zed_ai_academy" className="text-slate-400 hover:text-brand-text transition-colors"><span className="icon-twitter1"></span></Link></li>
                            <li><Link href="https://www.linkedin.com/in/winston-tinashe-5939b91b6/" className="text-slate-400 hover:text-brand-text transition-colors"><span className="icon-linkedin"></span></Link></li>
                        </ul>
                    </div>
                </div>
            </div>
        </div>
    );

    const BottomBar = () => (
        <div className="main-header-two__bottom pr-3">
            <div className="shape1"></div>
            <div className="main-header-two__bottom-inner flex items-center justify-between">
                <div className="main-header-two__bottom-left">
                    <div className="main-header-two__menu">
                        <div className="main-menu__main-menu-box flex items-center gap-6">
                            <button className="lg:hidden text-ink hover:text-brand-text transition-colors" onClick={handleMobileMenu}>
                                <MenuIcon className="h-5 w-5 md:h-6 md:w-6" />
                            </button>
                            <Menu />
                        </div>
                    </div>
                </div>
                <div className="main-header-two__bottom-right flex items-center">
                    {/* <button 
                        onClick={handlePopup} 
                        className="h-7 w-7 md:h-8 md:w-8 flex items-center justify-center rounded-xl md:rounded-2xl bg-slate-50 text-ink hover:bg-brand hover:text-white transition-all shadow-sm"
                    >
                        <Search className="h-4 w-4 md:h-5 md:w-5" />
                    </button> */}
                    
                    <button 
                        onClick={handleSidebar}
                        className="h-7 w-7 md:h-8 md:w-8 flex items-center justify-center rounded-xl md:rounded-2xl bg-ink text-white hover:bg-brand transition-all ml-2 md:ml-3 shadow-xl shadow-ink/10"
                    >
                        <MenuIcon className="h-4 w-4 md:h-5 md:w-5" />
                    </button>
                    
                    <AuthButtons notificationBell={notificationBell} />
                </div>
            </div>
        </div>
    );

    return (
        <>
            <header className="main-header main-header-two">
                <nav className="main-menu">
                    <div className="main-menu__wrapper">
                        <div className="container">
                            <div className="main-menu__wrapper-inner">
                                <div className="main-header-two__inner">
                                    <div className="logo-box-two lg:py-6">
                                        <Link href="/">
                                            <BrandLogo variant="onDark" priority className="my-1.5 h-auto w-[164px] xs:w-[180px] lg:my-0 lg:w-[240px] transition-transform hover:scale-105 duration-500" />
                                        </Link>
                                    </div>
                                    <div className="hidden lg:block">
                                        <TopBar />
                                    </div>
                                    <BottomBar />
                                </div>
                            </div>
                        </div>
                    </div>
                </nav>
            </header>

            <div className={`stricky-header stricky-header--style2 stricked-menu main-menu ${scroll ? "stricky-fixed" : ""}`}>
                <div className="sticky-header__content pr-3">
                    <div className="main-menu__wrapper">
                        <div className="container">
                            <div className="main-menu__wrapper-inner">
                                <div className="main-header-two__inner flex items-center justify-between">
                                    <div className="logo-box-two py-2">
                                        <Link href="/">
                                            <BrandLogo variant="onDark" className="h-auto w-[120px] md:w-[200px]" />
                                        </Link>
                                    </div>
                                    <div className="flex items-center gap-6 pr-3">
                                        <Menu />
                                        <div className="flex items-center gap-3 border-l pl-6 border-slate-100 ">
                                            
                                            <AuthButtons notificationBell={notificationBell} />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <MobileMenu handleMobileMenu={handleMobileMenu} />
        </>
    )
}
