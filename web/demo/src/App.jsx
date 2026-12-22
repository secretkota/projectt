import { SemanticFormDemo } from './components/SemanticFormDemo.jsx'

export default function App() {
  return (
    <div style={styles.app}>
      <main style={styles.main}>
        <div style={styles.panel}>
          <SemanticFormDemo />
        </div>
      </main>
    </div>
  )
}

const styles = {
  app: {
    minHeight: '100vh',
    background: '#f3f4f6',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  },
  header: {
    background: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 100%)',
    padding: '40px 24px',
    textAlign: 'center',
    color: 'white',
  },
  title: { margin: '0 0 8px', fontSize: 32, fontWeight: 800 },
  titleAccent: { color: '#a5b4fc' },
  main: { maxWidth: 720, margin: '0 auto', padding: '32px 16px' },
  panel: {
    background: 'white',
    borderRadius: 12,
    padding: 28,
    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
  },
}
