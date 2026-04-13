import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ManualCorrectionModal } from './ManualCorrectionModal';

const defaultProps = {
  entryId: 'entry-123',
  originalText: 'Hola, ¿cómo estás?',
  onConfirm: vi.fn(),
  onCancel: vi.fn(),
};

function renderModal(overrides = {}) {
  const props = { ...defaultProps, onConfirm: vi.fn(), onCancel: vi.fn(), ...overrides };
  render(<ManualCorrectionModal {...props} />);
  return props;
}

// Requirements: 6.1, 6.2, 6.3, 6.4, 6.5

describe('ManualCorrectionModal', () => {
  it('renders with the original text pre-populated in the text field', () => {
    renderModal();
    const textarea = screen.getByRole('textbox', { name: /texto corregido/i });
    expect((textarea as HTMLTextAreaElement).value).toBe('Hola, ¿cómo estás?');
  });

  it('clicking "Cancelar" calls onCancel without calling onConfirm', () => {
    const props = renderModal();
    fireEvent.click(screen.getByRole('button', { name: /cancelar corrección/i }));
    expect(props.onCancel).toHaveBeenCalledTimes(1);
    expect(props.onConfirm).not.toHaveBeenCalled();
  });

  it('clicking "Confirmar" calls onConfirm with the original text when unchanged', () => {
    const props = renderModal();
    fireEvent.click(screen.getByRole('button', { name: /confirmar corrección/i }));
    expect(props.onConfirm).toHaveBeenCalledTimes(1);
    expect(props.onConfirm).toHaveBeenCalledWith('entry-123', 'Hola, ¿cómo estás?');
  });

  it('after editing the text field and clicking "Confirmar", calls onConfirm with the new text', () => {
    const props = renderModal();
    const textarea = screen.getByRole('textbox', { name: /texto corregido/i });
    fireEvent.change(textarea, { target: { value: 'Texto corregido nuevo' } });
    fireEvent.click(screen.getByRole('button', { name: /confirmar corrección/i }));
    expect(props.onConfirm).toHaveBeenCalledWith('entry-123', 'Texto corregido nuevo');
  });

  it('clicking "Cancelar" does NOT call onConfirm (text is not modified)', () => {
    const props = renderModal();
    const textarea = screen.getByRole('textbox', { name: /texto corregido/i });
    fireEvent.change(textarea, { target: { value: 'Texto modificado' } });
    fireEvent.click(screen.getByRole('button', { name: /cancelar corrección/i }));
    expect(props.onConfirm).not.toHaveBeenCalled();
    expect(props.onCancel).toHaveBeenCalledTimes(1);
  });

  it('onConfirm receives the correct entryId', () => {
    const props = renderModal({ entryId: 'specific-id-456' });
    fireEvent.click(screen.getByRole('button', { name: /confirmar corrección/i }));
    expect(props.onConfirm).toHaveBeenCalledWith('specific-id-456', 'Hola, ¿cómo estás?');
  });
});
