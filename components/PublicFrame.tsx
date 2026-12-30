import localFont from 'next/font/local';
import '@/app/styles/site.css';
import EventPass from '@/components/site/EventPass';
import Footer from '@/components/site/Footer';
import Header from '@/components/site/Header';
import SiteData from '@/components/site/SiteData';
import WhatsApp from '@/components/site/WhatsApp';
import { getPublicData } from '@/lib/site/server';

const archivo = localFont({
  src: '../app/fonts/archivo-var.woff2',
  weight: '100 900',
  declarations: [{ prop: 'font-stretch', value: '62% 125%' }],
  variable: '--font-tk',
  display: 'swap',
  adjustFontFallback: 'Arial',
});

/**
 * Header, footer, event pass and data shared by all public pages.
 * Everything in site.css applies only inside .tk, so the portal and admin pages keep their own look.
 */
export default async function PublicFrame({ children, home }: { children: React.ReactNode; home?: boolean }) {
  return (
    <SiteData initial={await getPublicData()}>
      <div className={`tk ${archivo.variable}${home ? ' home' : ''}`}>
        <Header />
        <main id="main-content" tabIndex={-1}>
          {children}
        </main>
        <Footer />
        <WhatsApp />
        <EventPass />
      </div>
    </SiteData>
  );
}
