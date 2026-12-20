import './globals.css';
import Shell from '@/components/Shell';

export const metadata = {
  title: 'Callsheet · Football predictions',
  description: 'Predict the matches of your teams, compare with experts and friends.',
  manifest: '/manifest.json',
  appleWebApp: { capable: true, title: 'Callsheet', statusBarStyle: 'default' }
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#3B5BFF'
};

const themeScript = `try{var t=localStorage.getItem('cs-theme');if(!t){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.setAttribute('data-theme',t)}catch(e){}`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Archivo:wght@600;700;800;900&family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
        <link rel="apple-touch-icon" href="/icon.svg" />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
