'use client'
import Link from "next/link"

export default function Menu() {
    return (
        <ul className="main-menu__list">
            <li>
                <Link href="/">Home</Link>
            </li>
            <li>
                <Link href="/courses">Courses</Link>
            </li>
            <li>
                <Link href="/#academies">Academies</Link>
            </li>
            <li>
                <Link href="/ai-tutor">AI Tutor</Link>
            </li>
            <li>
                <Link href="/live-class">Live Class</Link>
            </li>
            <li>
                <Link href="/about">About</Link>
            </li>
            <li>
                <Link href="/contact">Contact</Link>
            </li>
        </ul>
    )
}
