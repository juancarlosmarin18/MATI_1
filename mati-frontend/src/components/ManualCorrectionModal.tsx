import { useState } from 'react';

interface ManualCorrectionModalProps {
  entryId: string;
  originalText: string;
  onConfirm: (id: string, correctedText: string) => void;
  onCancel: () => void;
}

export function ManualCorrectionModal({
  entryId,
  originalText,
  onConfirm,
  onCancel,
}: ManualCorrectionModalProps) {
  const [text, setText] = useState(originalText);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50" onClick={onCancel} />

      {/* Dialog */}
      <div className="relative z-10 bg-white rounded-xl shadow-xl p-6 w-full max-w-md mx-4">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Corregir traducción</h2>

        <textarea
          aria-label="Texto corregido"
          className="w-full border border-gray-300 rounded-lg p-3 text-base text-gray-800 resize-none focus:outline-none focus:ring-2 focus:ring-blue-400"
          rows={4}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />

        <div className="flex justify-end gap-3 mt-4">
          <button
            aria-label="Cancelar corrección"
            onClick={onCancel}
            className="min-w-[44px] min-h-[44px] px-4 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium focus:outline-none focus:ring-2 focus:ring-gray-400"
          >
            Cancelar
          </button>

          <button
            aria-label="Confirmar corrección"
            onClick={() => onConfirm(entryId, text)}
            className="min-w-[44px] min-h-[44px] px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium focus:outline-none focus:ring-2 focus:ring-blue-400"
          >
            Confirmar
          </button>
        </div>
      </div>
    </div>
  );
}
