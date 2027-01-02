import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { codeBlockLineCount, LINE_NUMBERS_MIN_LINES, shouldNumberCodeBlock } from '../.vitepress/markdownConfig.ts'

const lines = (count: number) => Array.from({ length: count }, (_, i) => `line ${i + 1}`).join('\n')

describe('shouldNumberCodeBlock', () => {
    it('短代码块不编号', () => {
        assert.equal(shouldNumberCodeBlock('only one'), false)
        assert.equal(shouldNumberCodeBlock(lines(LINE_NUMBERS_MIN_LINES - 1)), false)
        assert.equal(codeBlockLineCount(''), 0)
        assert.equal(codeBlockLineCount('a\n'), 1)
    })

    it('够长的代码块才编号', () => {
        assert.equal(shouldNumberCodeBlock(lines(LINE_NUMBERS_MIN_LINES)), true)
        assert.equal(shouldNumberCodeBlock(`${lines(LINE_NUMBERS_MIN_LINES)}\n`), true)
    })

    it('显式标记盖过长度', () => {
        assert.equal(shouldNumberCodeBlock('only one', 'ts:line-numbers'), true)
        assert.equal(shouldNumberCodeBlock('only one', 'ts:line-numbers=2'), true)
        assert.equal(shouldNumberCodeBlock(lines(20), 'js:no-line-numbers'), false)
        assert.equal(shouldNumberCodeBlock(lines(20), 'js:no-line-numbers {1}'), false)
    })
})
