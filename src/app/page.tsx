import { Hero } from '@/components/Hero/Hero';
import { Editorial } from '@/components/Editorial/Editorial';
import { Services } from '@/components/Services/Services';
import { Footer } from '@/components/Footer/Footer';

export default function Home() {
  return (
    <>
      <main>
        <Hero />
        <Editorial />
        <Services />
      </main>
      <Footer />
    </>
  );
}
