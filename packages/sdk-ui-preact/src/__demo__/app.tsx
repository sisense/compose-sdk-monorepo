import { measureFactory } from '@sisense/sdk-data';
import { ExecuteQuery, SisenseContextProvider } from '@sisense/sdk-ui';
import { useState } from 'preact/hooks';

import './app.css';
import preactLogo from './assets/preact.svg';
import * as DM from './data-model/sample-ecommerce';
import viteLogo from '/vite.svg';

export function App() {
  const [count, setCount] = useState(0);

  return (
    <>
      <div>
        <a href="https://vitejs.dev" target="_blank" rel="noreferrer">
          <img src={viteLogo} className="logo" alt="Vite logo" />
        </a>
        <a href="https://preactjs.com" target="_blank" rel="noreferrer">
          <img src={preactLogo} className="logo preact" alt="Preact logo" />
        </a>
      </div>
      <h1>Vite + Preact</h1>
      <div className="card">
        <button onClick={() => setCount((count) => count + 1)}>count is {count}</button>
      </div>
      <SisenseContextProvider
        url="http://"
        username=""
        password=""
        defaultDataSource={'Sample ECommerce'}
      />
      <ExecuteQuery
        dataSource={DM.DataSource}
        dimensions={[DM.Commerce.Date.Years]}
        measures={[measureFactory.sum(DM.Commerce.Cost)]}
        filters={[]}
      >
        {({ data }) => {
          if (!data || !data.rows[0] || !data.rows[0][1]) {
            return;
          }

          const cellText = data.rows[0][1].text ?? data.rows[0][1].data.toString().substring(0, 4);

          return <>{cellText}</>;
        }}
      </ExecuteQuery>
    </>
  );
}
