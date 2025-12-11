'use client'

import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Copy, Send, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

type Dialect = 'American' | 'British'
type Mode = 'Define' | 'Discover' | 'Validate'

interface Message {
  id: string
  role: 'user' | 'agent'
  content: string
  mode: Mode
  rawData?: any
}

interface DefineResponse {
  mode: 'define'
  status: string
  result: {
    idiom: string
    definition: string
    examples: string[]
    origin: string
    dialect_note: string
    equivalent?: string
  }
}

interface DiscoverResponse {
  mode: 'discover'
  status: string
  result: {
    scenario_understood: string
    suggested_idiom: {
      idiom: string
      meaning: string
      usage_example: string
    }
    also_consider: string[]
  }
}

interface ValidateResponse {
  mode: 'validate'
  status: string
  result: {
    idiom_checked: string
    scenario: string
    verdict: 'perfect_fit' | 'partially_fits' | 'doesnt_fit'
    verdict_symbol: string
    explanation: string
    better_alternative?: {
      idiom: string
      reason: string
      usage_example: string
    }
    note?: string
  }
}

type AgentResponse = DefineResponse | DiscoverResponse | ValidateResponse

const AGENT_ID = '693b42c11a5f30753c13c680'

const MODE_EXAMPLES = {
  Define: ['Break the ice', 'Bite the bullet', "Bob's your uncle"],
  Discover: [
    'Feeling nervous before a big event',
    'Someone who talks too much',
    'Working very hard'
  ],
  Validate: [
    "Check: 'Break a leg' for a job interview",
    "Check: 'Piece of cake' for something easy",
    "Check: 'Burn bridges' for working hard"
  ]
}

const PLACEHOLDERS = {
  Define: 'Enter an idiom (e.g., "What does kick the bucket mean?")',
  Discover: 'Describe a scenario (e.g., "Something bad happened and I must accept it")',
  Validate: 'Enter scenario + idiom (e.g., "My friend got promoted. I said break a leg")'
}

export default function HomePage() {
  const [dialect, setDialect] = useState<Dialect>('American')
  const [mode, setMode] = useState<Mode>('Define')
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages])

  const callAgent = async (query: string): Promise<AgentResponse | null> => {
    try {
      const res = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `[${dialect} English] [${mode} Mode] ${query}`,
          agent_id: AGENT_ID
        })
      })

      const data = await res.json()

      if (data.success && data.response) {
        try {
          const parsed =
            typeof data.response === 'string' ? JSON.parse(data.response) : data.response
          return parsed as AgentResponse
        } catch {
          return null
        }
      }
      return null
    } catch (error) {
      console.error('Agent call failed:', error)
      return null
    }
  }

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || loading) return

    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: input,
      mode
    }

    setMessages((prev) => [...prev, userMessage])
    setInput('')
    setLoading(true)

    const agentResponse = await callAgent(input)
    setLoading(false)

    if (agentResponse) {
      const agentMessage: Message = {
        id: `agent-${Date.now()}`,
        role: 'agent',
        content: input,
        mode,
        rawData: agentResponse
      }
      setMessages((prev) => [...prev, agentMessage])
    }
  }

  const handleExampleClick = (example: string) => {
    setInput(example)
    inputRef.current?.focus()
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
  }

  const getVerdictColor = (verdict: string) => {
    if (verdict === 'perfect_fit') return 'bg-green-100 text-green-800'
    if (verdict === 'partially_fits') return 'bg-amber-100 text-amber-800'
    return 'bg-red-100 text-red-800'
  }

  return (
    <div className="flex flex-col h-screen bg-gradient-to-b from-slate-50 to-slate-100">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white shadow-sm px-6 py-4">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Idiom Dictionary</h1>
              <p className="text-sm text-slate-600">Master English idioms across dialects</p>
            </div>
            {/* Dialect Toggle */}
            <div className="flex items-center gap-2 bg-slate-100 rounded-lg p-1">
              <button
                onClick={() => setDialect('American')}
                className={cn(
                  'px-4 py-2 rounded font-medium text-sm transition-all',
                  dialect === 'American'
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'text-slate-600 hover:text-slate-900'
                )}
              >
                US American
              </button>
              <button
                onClick={() => setDialect('British')}
                className={cn(
                  'px-4 py-2 rounded font-medium text-sm transition-all',
                  dialect === 'British'
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'text-slate-600 hover:text-slate-900'
                )}
              >
                UK British
              </button>
            </div>
          </div>

          {/* Mode Selector */}
          <Tabs value={mode} onValueChange={(val) => setMode(val as Mode)} className="w-full">
            <TabsList className="grid w-full grid-cols-3 bg-slate-100">
              <TabsTrigger
                value="Define"
                className={cn(
                  'data-[state=active]:bg-teal-500 data-[state=active]:text-white',
                  'transition-all'
                )}
              >
                Define
              </TabsTrigger>
              <TabsTrigger
                value="Discover"
                className={cn(
                  'data-[state=active]:bg-amber-500 data-[state=active]:text-white',
                  'transition-all'
                )}
              >
                Discover
              </TabsTrigger>
              <TabsTrigger
                value="Validate"
                className={cn(
                  'data-[state=active]:bg-pink-500 data-[state=active]:text-white',
                  'transition-all'
                )}
              >
                Validate
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </header>

      {/* Chat Area */}
      <ScrollArea className="flex-1 overflow-hidden">
        <div className="max-w-4xl mx-auto w-full px-6 py-8">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-96">
              <div className="text-center mb-8">
                <h2 className="text-3xl font-bold text-slate-900 mb-2">
                  {mode === 'Define' && 'Define Idioms'}
                  {mode === 'Discover' && 'Discover Idioms'}
                  {mode === 'Validate' && 'Validate Usage'}
                </h2>
                <p className="text-slate-600">
                  {mode === 'Define' && 'Look up any idiom and get its definition'}
                  {mode === 'Discover' &&
                    'Describe a scenario and discover the perfect idiom to use'}
                  {mode === 'Validate' &&
                    'Check if an idiom fits your context correctly'}
                </p>
              </div>

              {/* Example Prompts */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {MODE_EXAMPLES[mode].map((example, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleExampleClick(example)}
                    className="p-4 text-left rounded-lg border border-slate-200 hover:border-slate-400 hover:bg-white transition-all cursor-pointer group"
                  >
                    <p className="text-sm font-medium text-slate-900 group-hover:text-slate-950">
                      {example}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={cn(
                    'flex',
                    message.role === 'user' ? 'justify-end' : 'justify-start'
                  )}
                >
                  {message.role === 'user' ? (
                    <div className="max-w-md">
                      <Card className="bg-slate-900 text-white border-0">
                        <CardContent className="p-4">{message.content}</CardContent>
                      </Card>
                    </div>
                  ) : message.rawData ? (
                    <div className="max-w-2xl w-full">
                      {renderAgentResponse(message.rawData, () =>
                        copyToClipboard(message.rawData?.result?.idiom)
                      )}
                    </div>
                  ) : null}
                </div>
              ))}
              <div ref={scrollRef} />
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Input Bar */}
      <div className="border-t border-slate-200 bg-white px-6 py-4 shadow-lg">
        <form onSubmit={handleSendMessage} className="max-w-4xl mx-auto">
          <div className="flex gap-3">
            <Input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={PLACEHOLDERS[mode]}
              disabled={loading}
              className="flex-1 border-slate-300 focus:border-slate-400"
            />
            <Button
              type="submit"
              disabled={loading || !input.trim()}
              className={cn(
                'px-6 font-medium transition-all',
                mode === 'Define' && 'bg-teal-500 hover:bg-teal-600',
                mode === 'Discover' && 'bg-amber-500 hover:bg-amber-600',
                mode === 'Validate' && 'bg-pink-500 hover:bg-pink-600'
              )}
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )

  function renderAgentResponse(data: AgentResponse, onCopy: () => void) {
    const mode = data.mode

    if (mode === 'define') {
      const result = (data as DefineResponse).result
      return (
        <Card className="border-teal-200 bg-teal-50 border-2">
          <CardHeader className="border-b border-teal-200 pb-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-xl font-bold text-slate-900">{result.idiom}</h3>
                <p className="text-sm text-slate-600 mt-1">{result.definition}</p>
              </div>
              <button
                onClick={onCopy}
                className="p-2 hover:bg-teal-100 rounded transition-colors"
                title="Copy idiom"
              >
                <Copy className="w-4 h-4 text-teal-600" />
              </button>
            </div>
          </CardHeader>
          <CardContent className="pt-4 space-y-4">
            <div>
              <h4 className="font-semibold text-slate-900 mb-2">Examples</h4>
              <ul className="space-y-2">
                {result.examples.map((ex, idx) => (
                  <li key={idx} className="text-sm text-slate-700 italic border-l-2 border-teal-400 pl-3">
                    "{ex}"
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-slate-900 mb-1">Origin</h4>
              <p className="text-sm text-slate-700">{result.origin}</p>
            </div>
            {result.dialect_note && (
              <div>
                <h4 className="font-semibold text-slate-900 mb-1">Dialect Note</h4>
                <p className="text-sm text-slate-700">{result.dialect_note}</p>
              </div>
            )}
            {result.equivalent && (
              <div className="bg-white rounded p-3 border border-teal-200">
                <h4 className="font-semibold text-slate-900 mb-1">Other Dialect Equivalent</h4>
                <p className="text-sm text-slate-700">{result.equivalent}</p>
              </div>
            )}
          </CardContent>
        </Card>
      )
    }

    if (mode === 'discover') {
      const result = (data as DiscoverResponse).result
      return (
        <Card className="border-amber-200 bg-amber-50 border-2">
          <CardHeader className="border-b border-amber-200 pb-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-xl font-bold text-slate-900">{result.suggested_idiom.idiom}</h3>
                <p className="text-sm text-slate-600 mt-1">{result.suggested_idiom.meaning}</p>
              </div>
              <button
                onClick={onCopy}
                className="p-2 hover:bg-amber-100 rounded transition-colors"
                title="Copy idiom"
              >
                <Copy className="w-4 h-4 text-amber-600" />
              </button>
            </div>
          </CardHeader>
          <CardContent className="pt-4 space-y-4">
            <div>
              <h4 className="font-semibold text-slate-900 mb-2">Scenario Understood</h4>
              <p className="text-sm text-slate-700 italic">{result.scenario_understood}</p>
            </div>
            <div>
              <h4 className="font-semibold text-slate-900 mb-2">Usage Example</h4>
              <p className="text-sm text-slate-700 italic border-l-2 border-amber-400 pl-3">
                "{result.suggested_idiom.usage_example}"
              </p>
            </div>
            {result.also_consider && result.also_consider.length > 0 && (
              <div className="bg-white rounded p-3 border border-amber-200">
                <h4 className="font-semibold text-slate-900 mb-2">Also Consider</h4>
                <div className="flex flex-wrap gap-2">
                  {result.also_consider.map((alt, idx) => (
                    <Badge key={idx} variant="secondary" className="text-xs">
                      {alt}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )
    }

    if (mode === 'validate') {
      const result = (data as ValidateResponse).result
      const verdictMap = {
        perfect_fit: 'Perfect Fit',
        partially_fits: 'Partially Fits',
        doesnt_fit: "Doesn't Fit"
      }

      return (
        <Card className="border-pink-200 bg-pink-50 border-2">
          <CardHeader className="border-b border-pink-200 pb-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-xl font-bold text-slate-900">{result.idiom_checked}</h3>
                <Badge
                  className={cn(
                    'mt-2',
                    result.verdict === 'perfect_fit' && 'bg-green-100 text-green-800',
                    result.verdict === 'partially_fits' && 'bg-amber-100 text-amber-800',
                    result.verdict === 'doesnt_fit' && 'bg-red-100 text-red-800'
                  )}
                >
                  {result.verdict_symbol} {verdictMap[result.verdict]}
                </Badge>
              </div>
              <button
                onClick={onCopy}
                className="p-2 hover:bg-pink-100 rounded transition-colors"
                title="Copy idiom"
              >
                <Copy className="w-4 h-4 text-pink-600" />
              </button>
            </div>
          </CardHeader>
          <CardContent className="pt-4 space-y-4">
            <div>
              <h4 className="font-semibold text-slate-900 mb-2">Scenario</h4>
              <p className="text-sm text-slate-700 italic">{result.scenario}</p>
            </div>
            <div>
              <h4 className="font-semibold text-slate-900 mb-2">Explanation</h4>
              <p className="text-sm text-slate-700">{result.explanation}</p>
            </div>
            {result.better_alternative && (
              <div className="bg-white rounded p-3 border border-pink-200">
                <h4 className="font-semibold text-slate-900 mb-2">Better Alternative</h4>
                <p className="text-sm font-medium text-slate-900">{result.better_alternative.idiom}</p>
                <p className="text-sm text-slate-700 mt-1">{result.better_alternative.reason}</p>
                <p className="text-sm text-slate-700 italic mt-2 border-l-2 border-pink-400 pl-3">
                  "{result.better_alternative.usage_example}"
                </p>
              </div>
            )}
            {result.note && (
              <div className="bg-blue-50 rounded p-3 border border-blue-200">
                <p className="text-sm text-slate-700">{result.note}</p>
              </div>
            )}
          </CardContent>
        </Card>
      )
    }

    return (
      <Card className="border-red-200 bg-red-50 border-2">
        <CardContent className="p-4">
          <p className="text-sm text-red-800">Unable to process response. Please try again.</p>
        </CardContent>
      </Card>
    )
  }
}
