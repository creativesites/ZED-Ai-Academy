'use client'
import Link from "next/link";
import { useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { SignInButton, SignUpButton, UserButton } from "@clerk/nextjs";
import { X as XClose, Mail, Phone, LayoutDashboard, Sparkles, MessageCircle } from "lucide-react";
import { LaunchAcademyCTA } from "@/components/layout/LaunchAcademyCTA";
import { ChooseAcademyDropdown } from "@/components/layout/ChooseAcademyDropdown";
import { BrandLogo } from "@/components/shared/brand-logo"

const MobileMenu = ({ handleMobileMenu }) => {
  const { isSignedIn, isLoaded } = useAuth();

  return (
    <>
      <div className="mobile-nav__wrapper">
        <div className="mobile-nav__overlay mobile-nav__toggler" onClick={handleMobileMenu}></div>
        <div className="mobile-nav__content bg-gradient-to-br from-ink to-ink-hover p-8">
          <button className="mobile-nav__close absolute top-8 right-8 h-12 w-12 rounded-xl bg-white/10 flex items-center justify-center text-white" onClick={handleMobileMenu}>
            <XClose className="h-6 w-6" />
          </button>

          <div className="logo-box mb-10">
            <Link href="/" onClick={handleMobileMenu}>
              <BrandLogo variant="onDark" className="h-auto w-[200px]" />
            </Link>
          </div>

          <div className="mobile-nav__container mb-10">
            <ul className="space-y-4">
              <li><Link href="/" onClick={handleMobileMenu} className="text-2xl font-black text-white hover:text-brand-electric transition-colors">Home</Link></li>
              <li><Link href="/courses" onClick={handleMobileMenu} className="text-2xl font-black text-white hover:text-brand-electric transition-colors">Courses</Link></li>
              <li><Link href="/#academies" onClick={handleMobileMenu} className="text-2xl font-black text-white hover:text-brand-electric transition-colors">Academies</Link></li>
              <li><Link href="/ai-tutor" onClick={handleMobileMenu} className="text-2xl font-black text-white hover:text-brand-electric transition-colors">AI Tutor</Link></li>
              <li><Link href="/live-class" onClick={handleMobileMenu} className="text-2xl font-black text-white hover:text-brand-electric transition-colors">Live Class</Link></li>
              <li><Link href="/about" onClick={handleMobileMenu} className="text-2xl font-black text-white hover:text-brand-electric transition-colors">About</Link></li>
              <li><Link href="/contact" onClick={handleMobileMenu} className="text-2xl font-black text-white hover:text-brand-electric transition-colors">Contact</Link></li>
            </ul>
          </div>

          <div className="space-y-8 mb-12">
            <div className="flex items-start gap-4">
               <div className="h-10 w-10 rounded-xl bg-slate-50 flex items-center justify-center text-brand-text shrink-0">
                  <Mail className="h-5 w-5" />
               </div>
               <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Email Us</p>
                  <Link href="mailto:creativesites263@gmail.com" className="text-sm font-bold text-ink">creativesites263@gmail.com</Link>
               </div>
            </div>
            <div className="flex items-start gap-4">
               <div className="h-10 w-10 rounded-xl bg-slate-50 flex items-center justify-center text-brand-text shrink-0">
                  <Phone className="h-5 w-5" />
               </div>
               <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Call Us</p>
                  <Link href="tel:+260979046745" className="text-sm font-bold text-ink">0979 046 745</Link>
               </div>
            </div>
          </div>

          {isLoaded && (
            <div className="pt-8 border-t border-slate-100">
              {isSignedIn ? (
                <div className="flex flex-col gap-4">
                  <LaunchAcademyCTA variant="mobileMenu" />
                  <ChooseAcademyDropdown align="left" onNavigate={handleMobileMenu} />
                  <div className="flex items-center justify-center gap-4 py-3 rounded-xl bg-white/10">
                    <span className="text-sm font-bold text-slate-200">Manage Account</span>
                    <UserButton />
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  <SignUpButton mode="redirect">
                    <button className="flex items-center justify-center gap-3 w-full py-5 rounded-2xl bg-brand text-white font-black uppercase tracking-widest text-xs shadow-xl shadow-brand/20">
                      <Sparkles className="h-4 w-4" />
                      Start Learning Free
                    </button>
                  </SignUpButton>
                  <SignInButton mode="redirect">
                    <button className="w-full py-5 rounded-2xl border-2 border-slate-100 text-ink font-black uppercase tracking-widest text-xs">
                      Sign In
                    </button>
                  </SignInButton>
                </div>
              )}
            </div>
          )}

          <div className="flex gap-4 mt-12">
            <Link href="https://wa.me/260979046745" target="_blank" className="h-12 w-12 rounded-2xl bg-slate-50 text-slate-400 flex items-center justify-center hover:bg-[#25D366] hover:text-white transition-all">
              <MessageCircle className="h-5 w-5" />
            </Link>
            <Link href="mailto:creativesites263@gmail.com" className="h-12 w-12 rounded-2xl bg-slate-50 text-slate-400 flex items-center justify-center hover:bg-brand hover:text-white transition-all">
              <Mail className="h-5 w-5" />
            </Link>
            <Link href="/dashboard" onClick={handleMobileMenu} className="h-12 w-12 rounded-2xl bg-slate-50 text-slate-400 flex items-center justify-center hover:bg-ink hover:text-white transition-all">
              <LayoutDashboard className="h-5 w-5" />
            </Link>
          </div>
        </div>
      </div>
    </>
  );
};

export default MobileMenu;
