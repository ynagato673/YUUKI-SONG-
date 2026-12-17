import React, { useState } from 'react';
import JSZip from 'jszip';
import { Code2, Download, FileCode2, FolderTree, Info, X } from 'lucide-react';
import { ANDROID_PROJECT_FILES } from '../android/androidProjectFiles';

interface AndroidProjectDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AndroidProjectDrawer: React.FC<AndroidProjectDrawerProps> = ({
  isOpen,
  onClose,
}) => {
  const [selectedPath, setSelectedPath] = useState(
    ANDROID_PROJECT_FILES[ANDROID_PROJECT_FILES.length - 1].path
  );
  const [isZipping, setIsZipping] = useState(false);

  if (!isOpen) return null;

  const activeFile =
    ANDROID_PROJECT_FILES.find((f) => f.path === selectedPath) ?? ANDROID_PROJECT_FILES[0];

  const handleDownloadZip = async () => {
    setIsZipping(true);
    try {
      const zip = new JSZip();
      const rootFolder = zip.folder('YuukiSong-Android14');
      if (rootFolder) {
        ANDROID_PROJECT_FILES.forEach((file) => {
          rootFolder.file(file.path, file.content);
        });
      }
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'YuukiSong-Android14-KotlinCompose.zip';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } finally {
      setIsZipping(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
      <div
        onClick={onClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
      />

      <div className="relative w-full max-w-6xl h-[88vh] liquid-glass-elevated rounded-[30px] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-6 py-4 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-gradient-to-br from-violet-500/30 via-blue-500/30 to-cyan-400/30 border border-white/20 flex items-center justify-center">
              <Code2 size={20} className="text-cyan-200" />
            </div>
            <div>
              <h2 className="text-lg font-display font-bold text-white">
                Proyecto Android Studio · Kotlin & Jetpack Compose (API 34+)
              </h2>
              <p className="text-xs text-slate-300/80">
                Gradle · Haze Blur · Media3 ExoPlayer · TextureView MP4 · DataStore · MediaStore
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleDownloadZip}
              disabled={isZipping}
              className="liquid-glass-button px-4 py-2.5 rounded-2xl text-xs font-semibold text-white flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Download size={15} className="text-cyan-300" />
              {isZipping ? 'Generando ZIP...' : 'Descargar proyecto (.zip)'}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar visor de código Android"
              className="liquid-glass-button min-h-[42px] min-w-[42px] rounded-full flex items-center justify-center text-white"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Honest Build Transparency Banner */}
        <div className="px-6 py-3 bg-blue-950/40 border-b border-white/10 flex items-start gap-3 shrink-0">
          <Info size={16} className="text-cyan-300 mt-0.5 shrink-0" />
          <p className="text-xs text-slate-200/90 leading-relaxed">
            Este entorno web ejecuta Node.js y no dispone de Android SDK ni compilador Gradle para generar un archivo APK binario aquí. Puedes descargar el proyecto fuente completo en ZIP y compilar el APK directamente en Android Studio (Android 14 / API 34+).
          </p>
        </div>

        {/* File Browser + Source Code */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12">
          <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-white/10 overflow-y-auto p-3 space-y-1 max-h-48 lg:max-h-none">
            <div className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-300">
              <FolderTree size={14} />
              <span>Archivos del proyecto ({ANDROID_PROJECT_FILES.length})</span>
            </div>
            {ANDROID_PROJECT_FILES.map((file) => {
              const active = file.path === activeFile.path;
              return (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setSelectedPath(file.path)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-xs transition-colors ${
                    active
                      ? 'bg-white/15 text-cyan-200 font-semibold'
                      : 'text-slate-300 hover:bg-white/[0.06]'
                  }`}
                >
                  <FileCode2 size={14} className="shrink-0 opacity-80" />
                  <span className="truncate font-mono-tabular">{file.path}</span>
                </button>
              );
            })}
          </aside>

          <div className="lg:col-span-8 overflow-auto p-5 bg-[#040712]/70">
            <p className="text-xs font-mono-tabular text-cyan-200/90 mb-3 pb-2 border-b border-white/10">
              {activeFile.path}
            </p>
            <pre className="text-xs font-mono-tabular text-slate-200 leading-relaxed whitespace-pre">
              {activeFile.content}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
