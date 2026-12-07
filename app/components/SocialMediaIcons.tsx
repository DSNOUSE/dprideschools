import { socialLinks, type SocialPlatform } from '@/lib/social-links';

type SocialMediaIconsProps = {
  platforms?: SocialPlatform[];
  size?: 'sm' | 'md' | 'lg';
  className?: string;
};

const sizeClasses = {
  sm: 'w-6 h-6',
  md: 'w-8 h-8',
  lg: 'w-10 h-10',
};

export default function SocialMediaIcons({
  platforms = ['facebook', 'instagram', 'tiktok'],
  size = 'md',
  className = '',
}: SocialMediaIconsProps) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      {platforms.map((platform) => {
        const link = socialLinks[platform];
        if (!link) return null;
        return (
          <a
            key={platform}
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            className={`${sizeClasses[size]} bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center transition-all hover:scale-110`}
            aria-label={`Visit DPRIDE on ${link.label}`}
          >
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path d={link.iconPath} />
            </svg>
          </a>
        );
      })}
    </div>
  );
}
