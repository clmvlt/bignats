import { loader } from '@monaco-editor/react'
import * as monaco from 'monaco-editor'
import EditorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker'
import JsonWorker from 'monaco-editor/esm/vs/language/json/json.worker?worker'

// Monaco est embarqué : l'app doit fonctionner sans accès à internet.
self.MonacoEnvironment = { getWorker: (_, label) => label === 'json' ? new JsonWorker() : new EditorWorker() }

monaco.editor.defineTheme('bignats-light', {
	base: 'vs', inherit: true, rules: [],
	colors: { 'editor.background': '#ffffff', 'editorLineNumber.foreground': '#a8a1a2' },
})
monaco.editor.defineTheme('bignats-dark', {
	base: 'vs-dark', inherit: true, rules: [],
	colors: { 'editor.background': '#1f1d1e', 'editorLineNumber.foreground': '#6b6466' },
})
loader.config({ monaco })
