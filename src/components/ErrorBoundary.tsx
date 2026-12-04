import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Beklenmeyen bir hata oluştu.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Sponsorship ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F8F9FA] px-6">
          <div className="max-w-lg rounded-xl border border-[#E2E6EA] bg-white p-8">
            <p className="text-xs font-medium text-[#B91C1C]">Bağlantı veya Yetki Hatası</p>
            <h1 className="mt-2 font-display text-xl font-bold text-[#0B1215]">
              İşlem tamamlanamadı
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#4A5560]">
              Veritabanı isteği sırasında beklenmeyen bir durum oluştu. Sayfayı yenileyerek tekrar
              deneyebilirsiniz.
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.reload();
              }}
              className="mt-5 rounded-lg bg-[#0B1215] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#0A7B4F]"
            >
              Sayfayı Yenile
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
