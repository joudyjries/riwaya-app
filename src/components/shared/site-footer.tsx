import { useId } from 'react'
import { Link } from 'react-router'
import { ArrowUp, ArrowUpLeft } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useTranslation } from 'react-i18next'

import { siteConfig } from '@/config/site'
import { SocialIcon } from './social-icon'
import './site-footer.css'

const footerGroups = [
  {
    key: 'explore',
    links: [
      { href: '/templates', label: 'navigation.templates' },
      { href: '/how-it-works', label: 'navigation.howItWorks' },
      { href: '/pricing', label: 'navigation.pricing' },
      { href: '/about', label: 'navigation.about' },
    ],
  },
  {
    key: 'start',
    links: [
      { href: '/create-invitation', label: 'navigation.createInvitation' },
      { href: '/login', label: 'navigation.login' },
      { href: '/faq', label: 'navigation.faq' },
      { href: '/contact', label: 'navigation.contact' },
    ],
  },
] as const

export function SiteFooter() {
  const { t } = useTranslation()
  const id = useId()
  const reduced = useReducedMotion()
  const whatsappHref = siteConfig.whatsappUrl + (siteConfig.whatsappUrl.includes('?') ? '&' : '?') + 'text=' + encodeURIComponent(t('contact.whatsappMessage'))

  return (
    <footer className="site-footer" id="site-footer" aria-label={t('footer.region')}>
      <div className="container-shell">
        <div className="footer-main">
          <div className="footer-brand">
            <Link className="brand-mark home-identity footer-identity" to="/" aria-label={t('navigation.home') + ' — رِواية | RIWAYA'}>
              <span className="home-crest" aria-hidden="true" />
              <span className="home-wordmark" aria-hidden="true" />
            </Link>
            <motion.h2 className="footer-tagline" initial={reduced ? false : { opacity: 0, y: 8 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.25 }} transition={{ duration: 0.65 }}>
              {t('footer.tagline').split('\n').map((line, index) => <span key={line}>{index > 0 ? ' ' : ''}{line}</span>)}
            </motion.h2>
            <p className="footer-description">{t('footer.description')}</p>
          </div>

          <div className="footer-navigation">
            {footerGroups.map((group) => (
              <nav className="footer-link-group" key={group.key} aria-labelledby={id + '-' + group.key}>
                <h3 id={id + '-' + group.key}>{t('footer.' + group.key)}</h3>
                <ul>
                  {group.links.map((item) => <li key={item.href}><Link to={item.href}>{t(item.label)}</Link></li>)}
                </ul>
              </nav>
            ))}
          </div>

          <div className="footer-contact">
            <h3>{t('navigation.contact')}</h3>
            <a className="footer-whatsapp" href={whatsappHref} target="_blank" rel="noopener noreferrer">
              <SocialIcon name="whatsapp" size={27} />
              <span><span className="footer-whatsapp-label">{t('contact.whatsapp')}</span><span className="footer-phone" dir="ltr">+{siteConfig.whatsappNumber}</span></span>
              <ArrowUpLeft className="footer-external-arrow" aria-hidden="true" size={16} strokeWidth={1.4} />
            </a>
            <div className="footer-socials" role="group" aria-label={t('footer.follow')}>
              <a href={siteConfig.facebookUrl} target="_blank" rel="noopener noreferrer"><SocialIcon name="facebook" size={19} /><span>{t('footer.facebook')}</span></a>
              <a href={siteConfig.instagramUrl} target="_blank" rel="noopener noreferrer"><SocialIcon name="instagram" size={20} /><span>{t('footer.instagram')}</span></a>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <div className="footer-legal">
            <Link to="/privacy">{t('footer.privacy')}</Link>
            <span aria-hidden="true" />
            <Link to="/terms">{t('footer.terms')}</Link>
          </div>
          <button className="footer-back-top" type="button" onClick={() => {
            window.scrollTo({ top: 0, behavior: reduced ? 'instant' : 'smooth' })
            document.querySelector<HTMLAnchorElement>('.home-header .brand-mark')?.focus({ preventScroll: true })
          }} aria-label={t('footer.backToTop')} title={t('footer.backToTop')}><ArrowUp aria-hidden="true" size={17} strokeWidth={1.4} /></button>
          <p className="footer-copyright"><bdi>© {new Date().getFullYear()} {siteConfig.name}</bdi><span>{t('footer.rights')}</span></p>
        </div>
      </div>
    </footer>
  )
}
