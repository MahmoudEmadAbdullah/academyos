"use client";

import { useEffect, useState } from "react";
import { IconMenu2, IconWorld, IconX } from "@easy-edu/icons";
import { cn } from "cn";

import { BrandLockup } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/theme-toggle";

type Props = {
  otherLocale: string;
  otherHref: string;
  homeHref: string;
  solid?: boolean;
  links: { href: string; label: string }[];
  loginHref: string;
  startHref: string;
  labels: {
    brand: string;
    sections: string;
    login: string;
    cta: string;
    menu: string;
    closeMenu: string;
    otherLocale: string;
    otherLocaleShort: string;
    toLight: string;
    toDark: string;
  };
};

export function NavbarShell({ otherLocale, otherHref, homeHref, solid: alwaysSolid = false, links, loginHref, startHref, labels }: Props) {
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menu) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setMenu(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menu]);

  const solid = alwaysSolid || scrolled || menu;

  return (
    <header className={cn("nav", solid ? "on" : "top")}>
      <div className="wrap nav-in">
        <a href={homeHref} aria-label={labels.brand}>
          <BrandLockup inverted={!solid} className="text-[16.3px]" markClassName="size-[38px]" />
        </a>

        <nav className="links" aria-label={labels.sections}>
          {links.map((link) => (
            <a key={link.href} href={link.href}>
              {link.label}
            </a>
          ))}
        </nav>

        <div className="nav-end">
          <ThemeToggle compact toLight={labels.toLight} toDark={labels.toDark} />
          <a className="lang" href={otherHref} hrefLang={otherLocale} lang={otherLocale} aria-label={labels.otherLocale}>
            <IconWorld className="i" aria-hidden="true" />
            {labels.otherLocaleShort}
          </a>
          <a href={loginHref} className="login">
            {labels.login}
          </a>
          <Button href={startHref} size="sm" variant={solid ? "primary" : "white"}>
            {labels.cta}
          </Button>
          <button
            className="menu-btn"
            type="button"
            aria-label={menu ? labels.closeMenu : labels.menu}
            aria-expanded={menu}
            aria-controls="mobile-menu"
            onClick={() => setMenu(!menu)}
          >
            {menu ? <IconX className="i" aria-hidden="true" /> : <IconMenu2 className="i" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {menu && (
        <nav id="mobile-menu" className="mmenu-open" aria-label={labels.sections}>
          {links.map((link) => (
            <a key={link.href} href={link.href} onClick={() => setMenu(false)}>
              {link.label}
            </a>
          ))}
          <a href={loginHref} onClick={() => setMenu(false)}>
            {labels.login}
          </a>
          <a href={otherHref} hrefLang={otherLocale} lang={otherLocale}>
            {labels.otherLocale}
          </a>
          <Button href={startHref} onClick={() => setMenu(false)}>
            {labels.cta}
          </Button>
        </nav>
      )}
    </header>
  );
}
