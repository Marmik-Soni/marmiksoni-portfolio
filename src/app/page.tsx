import { Hero } from '@/components/Hero/Hero';
import { Editorial } from '@/components/Editorial/Editorial';
import { Process } from '@/components/Process/Process';
import { Work } from '@/components/Work/Work';
import { Footer } from '@/components/Footer/Footer';

export default function Home() {
  return (
    <>
      <main>
        <Hero />
        <Editorial />
        <Process />
        <Work />
      </main>
      <Footer />
    </>
  );
}
