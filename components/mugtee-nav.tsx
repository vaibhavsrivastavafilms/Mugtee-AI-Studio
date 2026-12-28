import MugteeChatbot from '@/components/mugtee-chatbot'
export default function MugteeNav() {
  const link: React.CSSProperties = { color: '#f5f0e1', textDecoration: 'none', fontWeight: 700, fontSize: 14 }
  return (<>
    <header style={{ position: 'sticky', top: 0, zIndex: 50, background: '#0a0a0a', borderBottom: '1px solid #262626', padding: '12px 20px', backdropFilter: 'blur(12px)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
      <a href="/" style={{ color: '#d4af37', fontWeight: 900, fontSize: 22, textDecoration: 'none' }}>MUGTEE<span style={{ color: '#f5f0e1', fontSize: 12, fontWeight: 700 }}> · AI Studio</span></a>
      <nav style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
        <a style={link} href="/director">Director</a>
        <a style={link} href="/my-projects">Mere Projects</a>
        <a style={link} href="/highlight">Highlight</a>
        <a style={link} href="/plans">Plans</a>
        <a style={{ ...link, background: '#d4af37', color: '#111', padding: '8px 14px', borderRadius: 10 }} href="/director">Pehla video free</a>
      </nav>
    </header><MugteeChatbot /></>
  )
}
