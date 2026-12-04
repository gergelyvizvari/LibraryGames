/**
 * Tools tests: glass appearance shows all buttons inline without More menu.
 * Existing compact/regular behavior preserved.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Tools } from './Tools'

vi.mock('../kit/sound', () => ({
  sound: { tap: vi.fn(), isMuted: () => false, setMuted: vi.fn() },
}))

vi.mock('./SoundIcon', () => ({
  SoundIcon: ({ muted }: { muted: boolean }) => <div data-testid="sound-icon">{muted ? 'muted' : 'playing'}</div>,
}))

vi.mock('./TeaCup', () => ({
  TeaCup: () => <div data-testid="tea-cup" />,
}))

vi.mock('./LauncherToolGlyph', () => ({
  LauncherToolGlyph: ({ kind }: { kind: string }) => <svg data-testid={`launcher-glyph-${kind}`} />,
}))

vi.mock('../kit/ShareButton', () => ({
  ShareButton: ({ hint, glyph }: { hint: string; glyph?: React.ReactNode }) => (
    <button data-testid="share-btn">
      {glyph || <span>share-icon</span>}
      {hint}
    </button>
  ),
}))

afterEach(() => {
  cleanup()
})

describe('Tools', () => {
  describe('glass appearance (launcher)', () => {
    it('renders all buttons inline without More toggle', () => {
      const mockOnLocale = vi.fn()
      const mockOnArrange = vi.fn()
      const mockOnDone = vi.fn()

      render(
        <Tools
          onLocale={mockOnLocale}
          appearance="glass"
          onArrange={mockOnArrange}
          onDone={mockOnDone}
          arranging={false}
        />
      )

      // Should show language button
      expect(screen.getByRole('button', { name: /language/i })).toBeTruthy()

      // Should show sound button with launcher glyph
      expect(screen.getByRole('button', { name: /sound/i })).toBeTruthy()
      expect(screen.getByTestId('launcher-glyph-sound')).toBeTruthy()

      // Should show share button (with glyph passed but not tested since mocked)
      expect(screen.getByTestId('share-btn')).toBeTruthy()

      // Should show support with launcher glyph
      expect(screen.getByRole('link', { name: /support/i })).toBeTruthy()
      expect(screen.getByTestId('launcher-glyph-support')).toBeTruthy()

      // Should show Arrange button
      expect(screen.getByRole('button', { name: /arrange/i })).toBeTruthy()

      // Should NOT have More menu toggle
      expect(screen.queryByRole('button', { name: /more/i })).toBeFalsy()
      expect(screen.queryByRole('menu')).toBeFalsy()
    })

    it('shows Done button when arranging=true', () => {
      const mockOnLocale = vi.fn()
      const mockOnDone = vi.fn()

      render(
        <Tools
          onLocale={mockOnLocale}
          appearance="glass"
          onDone={mockOnDone}
          arranging={true}
        />
      )

      const doneBtn = screen.getByRole('button', { name: /done/i })
      expect(doneBtn).toBeTruthy()

      fireEvent.click(doneBtn)
      expect(mockOnDone).toHaveBeenCalled()
    })

    it('shows muted glyph when sound is muted', () => {
      const mockOnLocale = vi.fn()

      render(
        <Tools
          onLocale={mockOnLocale}
          appearance="glass"
          arranging={false}
        />
      )

      // Should show sound button
      const soundBtn = screen.getByRole('button', { name: /sound/i })
      expect(soundBtn).toBeTruthy()

      // Click to mute
      fireEvent.click(soundBtn)

      // Now should show muted glyph
      expect(screen.getByTestId('launcher-glyph-muted')).toBeTruthy()
    })

    it('calls onArrange when Arrange button clicked', () => {
      const mockOnLocale = vi.fn()
      const mockOnArrange = vi.fn()

      render(
        <Tools
          onLocale={mockOnLocale}
          appearance="glass"
          onArrange={mockOnArrange}
        />
      )

      const arrangeBtn = screen.getByRole('button', { name: /arrange/i })
      fireEvent.click(arrangeBtn)
      expect(mockOnArrange).toHaveBeenCalled()
    })
  })

  describe('compact mode (non-glass)', () => {
    it('shows More toggle with menu items', () => {
      const mockOnLocale = vi.fn()
      const mockOnArrange = vi.fn()

      render(
        <Tools
          onLocale={mockOnLocale}
          compact={true}
          onArrange={mockOnArrange}
        />
      )

      // Should show language button
      expect(screen.getByRole('button', { name: /language/i })).toBeTruthy()

      // Should show sound button
      expect(screen.getByTestId('sound-icon')).toBeTruthy()

      // Should show More toggle
      const moreBtn = screen.getByRole('button', { name: /more/i })
      expect(moreBtn).toBeTruthy()

      // Click More to open menu
      fireEvent.click(moreBtn)

      // Should now show share and support in menu
      expect(screen.getByTestId('share-btn')).toBeTruthy()
      expect(screen.getByTestId('tea-cup')).toBeTruthy()
    })
  })

  describe('regular mode', () => {
    it('shows all buttons inline', () => {
      const mockOnLocale = vi.fn()

      render(
        <Tools onLocale={mockOnLocale} />
      )

      // Should show language button
      expect(screen.getByRole('button', { name: /language/i })).toBeTruthy()

      // Should show sound button
      expect(screen.getByTestId('sound-icon')).toBeTruthy()

      // Should show share button
      expect(screen.getByTestId('share-btn')).toBeTruthy()

      // Should show support (tea cup)
      expect(screen.getByTestId('tea-cup')).toBeTruthy()

      // Should NOT have More toggle
      expect(screen.queryByRole('button', { name: /more/i })).toBeFalsy()
    })
  })
})
