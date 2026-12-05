import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ChampionshipFlashModal from '@/components/ChampionshipFlashModal';
import FloatingWhatsApp from '@/components/FloatingWhatsApp';

export default function PublicFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-[#f7f6f3] text-[#171717]">
      <Navbar />
      <ChampionshipFlashModal />
      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">{children}</main>
      <Footer />
      <FloatingWhatsApp />
    </div>
  );
}
