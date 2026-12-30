import PublicFrame from '@/components/PublicFrame';
import ContactForm from '@/components/site/ContactForm';
import Pic from '@/components/site/Pic';
import { WHATSAPP_HELP, whatsapp } from '@/lib/site/content';

export const revalidate = 60;

export default function ContactPage() {
  return (
    <PublicFrame>
      <div className="band blue">
        <div className="in two" style={{ alignItems: 'start' }}>
          <div className="t">
            <h1>Contact Team Kabirians</h1>
            <p className="lead">
              Have a question about the team, admissions, events, or published results? Send us a message and we’ll be glad to hear
              from you.
            </p>
            <p>
              <strong>WhatsApp</strong>
              <br />
              <a href={whatsapp(WHATSAPP_HELP)} target="_blank" rel="noopener noreferrer">
                0316 6216408
              </a>
            </p>
            <p className="aff">
              <Pic n={57} /> Team Kabirians Taekwondo, associated with Pakistan Taekwondo Lovers
            </p>
          </div>
          <ContactForm />
        </div>
      </div>
    </PublicFrame>
  );
}
