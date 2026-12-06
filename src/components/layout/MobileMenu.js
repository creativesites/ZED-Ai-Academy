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
        <div className="mobile-nav__content bg-gradient-to-br from-ink to-ink-hover p-6 sm:p-8 overflow-y-auto">
          <button type="button" aria-label="Close navigation menu" className="mobile-nav__close absolute top-5 right-5 h-11 w-11 rounded-xl bg-white/10 flex items-center justify-center text-white" onClick={handleMobileMenu}>
            <XClose className="h-5 w-5" />
          </button>

          <div className="logo-box mb-8">
            <Link href="/" onClick={handleMobileMenu}>
              <BrandLogo variant="onDark" className="h-auto w-[176px]" />
            </Link>
          </div>

          <div className="mobile-nav__container mb-8">
            <ul className="space-y-1">
              <li><Link href="/" onClick={handleMobileMenu} className="block py-2 text-xl font-black text-white hover:text-brand-electric transition-colors">Home</Link></li>
              <li><Link href="/courses" onClick={handleMobileMenu} className="block py-2 text-xl font-black text-white hover:text-brand-electric transition-colors">Courses</Link></li>
              <li><Link href="/#academies" onClick={handleMobileMenu} className="block py-2 text-xl font-black text-white hover:text-brand-electric transition-colors">Academies</Link></li>
              <li><Link href="/ai-tutor" onClick={handleMobileMenu} className="block py-2 text-xl font-black text-white hover:text-brand-electric transition-colors">AI Tutor</Link></li>
              <li><Link href="/live-class" onClick={handleMobileMenu} className="block py-2 text-xl font-black text-white hover:text-brand-electric transition-colors">Live Class</Link></li>
              <li><Link href="/about" onClick={handleMobileMenu} className="block py-2 text-xl font-black text-white hover:text-brand-electric transition-colors">About</Link></li>
              <li><Link href="/contact" onClick={handleMobileMenu} className="block py-2 text-xl font-black text-white hover:text-brand-electric transition-colors">Contact</Link></li>
            </ul>
          </div>

          <div className="space-y-4 mb-8">
            <div className="flex items-center gap-3.5">
               <div className="h-10 w-10 rounded-lg bg-white/10 flex items-center justify-center text-brand-electric shrink-0">
                  <Mail className="h-5 w-5" />
               </div>
               <div className="min-w-0">
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Email Us</p>
                  <Link href="mailto:creativesites263@gmail.com" className="text-sm font-bold text-white hover:text-brand-electric break-all">creativesites263@gmail.com</Link>
               </div>
            </div>
            <div className="flex items-center gap-3.5">
               <div className="h-10 w-10 rounded-lg bg-white/10 flex items-center justify-center text-brand-electric shrink-0">
                  <Phone className="h-5 w-5" />
               </div>
               <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Call Us</p>
                  <Link href="tel:+260979046745" className="text-sm font-bold text-white hover:text-brand-electric">0979 046 745</Link>
               </div>
            </div>
          </div>

          {isLoaded && (
            <div className="pt-6 border-t border-white/10">
              {isSignedIn ? (
                <div className="flex flex-col gap-3">
                  <LaunchAcademyCTA variant="mobileMenu" />
                  <ChooseAcademyDropdown align="left" onNavigate={handleMobileMenu} className="w-full" />
                  <div className="flex items-center justify-center gap-4 py-3 rounded-xl bg-white/10">
                    <span className="text-sm font-bold text-slate-200">Manage Account</span>
                    <UserButton />
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  <SignUpButton mode="redirect">
                    <button className="flex items-center justify-center gap-2.5 w-full min-h-12 py-3.5 rounded-xl bg-brand text-white font-black uppercase tracking-widest text-xs shadow-xl shadow-brand/20">
                      <Sparkles className="h-4 w-4" />
                      Start Learning Free
                    </button>
                  </SignUpButton>
                  <SignInButton mode="redirect">
                    <button className="w-full min-h-12 py-3.5 rounded-xl border border-white/25 bg-white/5 text-white font-black uppercase tracking-widest text-xs hover:bg-white/10">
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
