import Container from './Container';
import { socialLinkList } from '@/lib/social-links';

/**
 * A vibrant, interactive "Follow Us" section for the landing page.
 * Each platform card uses its brand colour, a subtle glow, lift-on-hover
 * animation and a direct follow link to the official DPRIDE profile.
 */
export default function SocialMediaSection() {
  return (
    <section className="relative py-20 overflow-hidden bg-gradient-to-br from-[#1e3a8a] via-[#2545a6] to-[#FF6D1C]">
      {/* Decorative background accents */}
      <div className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-white/5 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-amber-300/10 blur-3xl" />

      <Container className="!bg-transparent !shadow-none !my-0">
        <div className="text-center mb-14">
          <span className="inline-block px-4 py-1 mb-4 text-xs font-semibold tracking-widest text-white/90 uppercase rounded-full bg-white/15 backdrop-blur-sm">
            Stay Connected
          </span>
          <h2 className="text-4xl md:text-5xl font-bold text-white">
            Follow the DPRIDE Story
          </h2>
          <p className="mt-4 text-lg text-blue-100 max-w-2xl mx-auto">
            Discover life at DPRIDE — classroom moments, achievements, events and
            the little victories that make our community special. Come join the
            conversation!
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {socialLinkList.map((link) => (
            <a
              key={link.platform}
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Follow DPRIDE International School on ${link.label}`}
              className="group relative overflow-hidden rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 p-8 text-center transition-all duration-300 hover:-translate-y-2 hover:bg-white/20 hover:shadow-2xl focus:outline-none focus:ring-4 focus:ring-white/40"
            >
              {/* Brand-coloured glow that fades in on hover */}
              <div
                className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-20 transition-opacity duration-300"
                style={{ background: `radial-gradient(circle at 50% 0%, ${link.color}, transparent 70%)` }}
              />

              <div className="relative z-10 flex flex-col items-center">
                <div
                  className="flex items-center justify-center w-16 h-16 mb-5 rounded-2xl bg-white text-white shadow-lg transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6"
                  style={{ color: link.color }}
                >
                  <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path d={link.iconPath} />
                  </svg>
                </div>

                <h3 className="text-2xl font-bold text-white">{link.label}</h3>
                <p className="mt-1 text-sm font-medium text-blue-100">{link.handle}</p>
                <p className="mt-3 text-sm text-blue-100/80 min-h-[40px]">
                  {platformBlurb[link.platform]}
                </p>

                <span className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white text-sm font-semibold transition-colors duration-300 group-hover:bg-amber-300"
                  style={{ color: '#1e3a8a' }}>
                  Follow Us
                  <svg className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                  </svg>
                </span>
              </div>
            </a>
          ))}
        </div>
      </Container>
    </section>
  );
}

const platformBlurb: Record<string, string> = {
  facebook: 'News, announcements and community updates from our school family.',
  instagram: 'A daily glimpse into campus life, creativity and student achievements.',
  tiktok: 'Fun, bite-sized highlights from the DPRIDE community — come take a peek!',
};
