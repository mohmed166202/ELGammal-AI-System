import React, { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { ragApi } from '../services/api'
// Full-screen page without sidebar/header per request

export default function GammaPt() {
  const [query, setQuery] = useState('')

  const askMutation = useMutation({
    mutationFn: (payload) => ragApi.ask(payload),
  })

  // Upload and web search removed per request

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <div className="flex items-center justify-center border-b bg-white p-4">
        <h1 className="text-xl font-bold">
          <span className="text-orange-500">G</span>
          <span className="text-gray-900">amma-pt</span>
        </h1>
      </div>
      <div className="flex-1 flex flex-col items-center">
        <div className="w-full max-w-3xl flex-1 p-4 flex flex-col gap-4">
          <div className="flex-1 overflow-auto rounded-lg bg-white p-4 shadow">
            {askMutation.data?.data ? (
              <div className="space-y-4">
                {Array.isArray(askMutation.data.data.contexts) && (
                  <div className="text-sm text-gray-500">Contexts retrieved: {askMutation.data.data.contexts.length}</div>
                )}
                <div className="whitespace-pre-wrap text-gray-900">{askMutation.data.data.answer || 'No answer returned.'}</div>
              </div>
            ) : (
              <div className="text-gray-500">Ask anything about your inventory and products...</div>
            )}
          </div>
          <div className="sticky bottom-0">
            <div className="bg-white shadow rounded-xl p-2 flex gap-2">
              <input
                className="flex-1 px-3 py-2 outline-none"
                placeholder="Ask Gamma-pt about products, prices, stock..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && query.trim() && !askMutation.isLoading) {
                    askMutation.mutate({ query })
                    setQuery('')
                  }
                }}
              />
              <button
                className="btn btn-primary"
                disabled={askMutation.isLoading || !query.trim()}
                onClick={() => { askMutation.mutate({ query }); setQuery('') }}
              >
                {askMutation.isLoading ? 'Thinking…' : 'Send'}
              </button>
            </div>
            <div className="text-xs text-center text-gray-500 mt-2">
              Powered by RAG over MySQL products. No file uploads.
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}


