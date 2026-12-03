import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { App as AntApp, ConfigProvider } from 'antd';
import viVN from 'antd/locale/vi_VN';
import dayjs from 'dayjs';
import 'dayjs/locale/vi';
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { AuthProvider } from './auth';
import './styles.css';

dayjs.locale('vi');
const qc = new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false, staleTime: 15_000 } } });
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ConfigProvider locale={viVN} theme={{ token: { colorPrimary: '#B3121B', colorInfo: '#2463EB', colorSuccess: '#1F8A4C', colorWarning: '#B77900', colorError: '#B3121B', colorBgLayout: '#F5F3F1', colorBorder: '#ECE6E1', colorBorderSecondary: '#ECE6E1', borderRadius: 10, fontSize: 14, fontFamily: '"Be Vietnam Pro", system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif' }, components: { Menu: { itemSelectedBg: '#B3121B', itemSelectedColor: '#ffffff', itemBorderRadius: 9, itemHeight: 38, groupTitleFontSize: 11 }, Table: { headerBg: '#FBF9F8', headerColor: '#6b7079' }, Card: { borderRadiusLG: 14 } } }}>
      <AntApp>
        <QueryClientProvider client={qc}>
          <BrowserRouter><AuthProvider><App /></AuthProvider></BrowserRouter>
        </QueryClientProvider>
      </AntApp>
    </ConfigProvider>
  </React.StrictMode>,
);
