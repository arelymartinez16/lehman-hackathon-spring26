import "./globals.css";

export const metadata = {
  title: "SyllabusSync",
  description: "Turn your syllabus into a calendar",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
