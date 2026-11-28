import { Navbar } from '@/components/Navbar/Navbar';
import { Hero } from '@/components/Hero/Hero';
import { Editorial } from '@/components/Editorial/Editorial';
import { Services } from '@/components/Services/Services';
import { Contact } from '@/components/Contact/Contact';

export default function Home() {
  return (
    <div className="page">
      <Navbar />
      <main>
        <Hero />
        <Editorial />
        <Services />
      </main>
      <Contact />
    </div>
  );
}
