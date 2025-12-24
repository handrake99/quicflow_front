import { useState, useEffect, useRef } from 'react'
import { useQuic } from './hooks/useQuic'

function App() {
  const [messages, setMessages] = useState([])
  const [logs, setLogs] = useState([])
  const [input, setInput] = useState('')
  const [config, setConfig] = useState(null)

  // State for config content (URL)
  const [serverUrl, setServerUrl] = useState('')

  const { status, error, connect, disconnect, sendMessage: sendQuicMessage, listenForLogs } = useQuic(serverUrl);

  // Load config
  useEffect(() => {
    fetch('/config.json')
      .then(res => res.json())
      .then(data => {
        setConfig(data)
        setServerUrl(data.serverUrl || 'https://localhost:4433')
      })
      .catch(err => console.error("Failed to load config", err))
  }, [])

  // Auto-listen for logs when connected
  useEffect(() => {
    if (status === 'connected') {
      listenForLogs((msg) => {
        setLogs(prev => [...prev, msg])
      })
    }
  }, [status, listenForLogs])

  const handleConnect = () => {
    if (status === 'connected') {
      disconnect()
    } else {
      connect()
    }
  }

  const sendMessage = async (e) => {
    e.preventDefault()
    if (!input || status !== 'connected') return

    const msgText = input
    setMessages(prev => [...prev, { type: 'sent', text: msgText }])
    setInput('')

    try {
      const response = await sendQuicMessage(msgText)
      if (response) {
        setMessages(prev => [...prev, { type: 'received', text: response }])
      }
    } catch (err) {
      setMessages(prev => [...prev, { type: 'error', text: 'Failed to send: ' + err.toString() }])
    }
  }

  return (
    <div className="flex h-screen w-full bg-[#020617] text-slate-100 overflow-hidden font-sans selection:bg-indigo-500/30">
      {/* Background Ambience */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-indigo-900/20 rounded-full blur-[100px]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-purple-900/20 rounded-full blur-[100px]"></div>
      </div>

      {/* Left Panel: Chat / Interaction */}
      <div className="w-1/2 flex flex-col p-6 z-10 relative border-r border-white/5">
        <header className="mb-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-spark-gradient flex items-center justify-center shadow-lg shadow-purple-500/20">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight">QuicFlow</h1>
              <div className="flex items-center gap-1.5 opacity-60">
                <div className={`w-1.5 h-1.5 rounded-full ${status === 'connected' ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.6)]' : 'bg-slate-500'}`}></div>
                <span className="text-[10px] font-medium uppercase tracking-wider">{status}</span>
              </div>
            </div>
          </div>

          <button
            onClick={handleConnect}
            className={`px-5 py-2 rounded-full text-xs font-semibold tracking-wide transition-all duration-300 border ${status === 'connected'
                ? 'border-red-500/30 text-red-400 hover:bg-red-500/10'
                : 'bg-white text-slate-900 border-transparent hover:shadow-[0_0_15px_rgba(255,255,255,0.3)] hover:scale-105'
              }`}
          >
            {status === 'connected' ? 'Disconnect' : 'Connect Server'}
          </button>
        </header>

        {error && (
          <div className="mx-2 mt-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-200 text-xs font-medium flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            {error}
          </div>
        )}

        <div className="flex-1 overflow-y-auto space-y-6 mb-6 px-2 py-4 scrollbar-thin">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-center space-y-4 opacity-40">
              <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 flex items-center justify-center backdrop-blur-sm border border-white/5">
                <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
              </div>
              <div>
                <h3 className="text-lg font-medium text-white">Start a Conversation</h3>
                <p className="text-sm text-slate-400">Connect to the QUIC server to begin</p>
              </div>
            </div>
          )}
          {messages.map((msg, idx) => (
            <div key={idx} className={`group flex ${msg.type === 'sent' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] p-4 rounded-2xl backdrop-blur-md shadow-sm transition-all duration-300 ${msg.type === 'sent'
                  ? 'bg-indigo-600/20 border border-indigo-500/30 text-indigo-50 rounded-tr-sm'
                  : msg.type === 'error'
                    ? 'bg-red-500/10 border border-red-500/20 text-red-200'
                    : 'bg-slate-800/40 border border-white/5 text-slate-200 rounded-tl-sm'
                }`}>
                <p className="text-sm leading-relaxed">{msg.text}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="relative z-20">
          <form onSubmit={sendMessage} className="relative group">
            <div className={`absolute -inset-0.5 rounded-2xl bg-gradient-to-r from-yellow-400 via-pink-500 to-indigo-500 opacity-30 blur transition duration-1000 group-hover:opacity-60 ${status === 'connected' ? 'opacity-30' : 'opacity-0'}`}></div>
            <div className="relative flex items-center bg-[#0f1420] rounded-2xl border border-white/10 shadow-xl overflow-hidden">
              <input
                type="text"
                className="flex-1 bg-transparent px-5 py-4 text-white placeholder-slate-500 focus:outline-none text-sm"
                placeholder={status === 'connected' ? "Type your message..." : "Connect to send messages"}
                value={input}
                onChange={e => setInput(e.target.value)}
                disabled={status !== 'connected'}
              />
              <button
                type="submit"
                className={`mr-2 p-2 rounded-xl transition-all ${input.trim() && status === 'connected'
                    ? 'bg-white text-indigo-900 hover:scale-105 shadow-lg'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                disabled={!input.trim() || status !== 'connected'}
              >
                <svg className="w-5 h-5 transform rotate-90" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
              </button>
            </div>
          </form>
          <div className="mt-3 text-center">
            <p className="text-[10px] text-slate-600 font-medium tracking-wide">POWERED BY WEBTRANSPORT</p>
          </div>
        </div>
      </div>

      {/* Right Panel: Logs */}
      <div className="w-1/2 flex flex-col bg-[#050811] z-10 relative">
        <header className="px-6 py-5 border-b border-white/5 flex justify-between items-center bg-[#070b16]">
          <h2 className="text-sm font-semibold text-slate-400 flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
            Server Logs
          </h2>
          <button onClick={() => setLogs([])} className="text-[10px] bg-slate-800/50 hover:bg-slate-800 text-slate-400 px-2 py-1 rounded transition-colors uppercase tracking-wider">
            Clear Console
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-4 space-y-1 font-mono text-xs">
          {logs.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-slate-700 space-y-3">
              <div className="w-1 h-12 bg-gradient-to-b from-transparent via-slate-700 to-transparent"></div>
              <p>Awaiting Data Stream</p>
            </div>
          )}
          {logs.map((log, idx) => (
            <div key={idx} className="flex gap-3 text-emerald-400/80 hover:text-emerald-300 hover:bg-white/5 -mx-2 px-4 py-1.5 transition-colors border-l-2 border-transparent hover:border-emerald-500/50">
              <span className="text-slate-600 shrink-0 select-none w-16 text-right">{new Date().toLocaleTimeString([], { hour12: false })}</span>
              <span className="break-all">{log}</span>
            </div>
          ))}
        </div>

        <div className="px-4 py-2 bg-[#02040a] border-t border-white/5 text-[10px] text-slate-600 flex justify-between font-mono">
          <span>STREAM_ID: 0x0</span>
          <span>RTT: -- ms</span>
        </div>
      </div>
    </div>
  )
}

export default App
