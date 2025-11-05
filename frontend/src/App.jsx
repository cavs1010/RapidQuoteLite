import { useState } from 'react'
import { Client } from '@langchain/langgraph-sdk'

function App() {
  const [count, setCount] = useState(0)

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="max-w-2xl w-full bg-white rounded-xl shadow-2xl p-8">
        <h1 className="text-4xl font-bold text-indigo-600 mb-4">
          Coffee Quote System
        </h1>

        <div className="bg-green-50 border-l-4 border-green-500 p-4 mb-6">
          <h2 className="text-lg font-semibold text-green-800 mb-2">
            ✅ Setup Complete!
          </h2>
          <ul className="text-sm text-green-700 space-y-1">
            <li>✓ React + Vite running</li>
            <li>✓ TailwindCSS working (you can see these styles!)</li>
            <li>✓ LangGraph SDK imported successfully</li>
          </ul>
        </div>

        <div className="space-y-4">
          <button
            onClick={() => setCount((count) => count + 1)}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 px-6 rounded-lg transition duration-200 shadow-md hover:shadow-lg"
          >
            Test Counter: {count}
          </button>

          <p className="text-gray-600 text-center text-sm">
            Click the button to test React state management
          </p>
        </div>
      </div>
    </div>
  )
}

export default App
