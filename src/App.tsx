import React, { useEffect, useState } from 'react';
import { ethers } from 'ethers';
import './App.css';
// 加载状态组件
const LoadingSpinner: React.FC = () => (
  <div style={{
    display: 'inline-block',
    width: '20px',
    height: '20px',
    border: '3px solid rgba(255,255,255,.3)',
    borderRadius: '50%',
    borderTopColor: 'white',
    animation: 'spin 1s ease-in-out infinite',
    marginRight: '8px',
    verticalAlign: 'middle'
  }}>
    <style>
      {`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}
    </style>
  </div>
);

const App: React.FC = () => {
  const [points, setPoints] = useState<number>(0);
  const [tokenId, setTokenId] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  
  // 合约ABI定义
  const abi = [
    'function mintINFT(address to, string memory aiModelURI) public returns (uint256)',
    'function loyaltyPoints(uint256 tokenId) view returns (uint256)'
  ];

  // 简单的webApp模拟对象
  const webApp = {
    ready: () => console.log('WebApp ready'),
    expand: () => console.log('WebApp expanded'),
    showAlert: (message: string) => alert(message),
    showScanQrPopup: (options: { text: string }, callback: (qrText: string) => void) => {
      const qrText = prompt(options.text + '\nEnter QR code text:');
      if (qrText) callback(qrText);
    },
    initDataUnsafe: {
      user: { id: 12345 }
    }
  };

  useEffect(() => {
    webApp.ready();
    webApp.expand();
  }, []);

  const connectWallet = async (): Promise<ethers.Signer | null> => {
    try {
      if (!window.ethereum) {
        webApp.showAlert('No wallet found. Please install MetaMask.');
        return null;
      }
      const provider = new ethers.providers.Web3Provider(window.ethereum);
      await provider.send('eth_requestAccounts', []);
      return provider.getSigner();
    } catch (error: any) {
      webApp.showAlert('Wallet connection failed: ' + error.message);
      return null;
    }
  };

  const claimINFT = async () => {
    setLoading(true);
    webApp.showScanQrPopup({ text: 'Scan to claim XX Milk Tea iNFT' }, async (qrText: string) => {
      try {
        const signer = await connectWallet();
        if (!signer) return;
        const contractAddress = '0xYourContractAddress'; // 替换为0G测试网合约地址
        const contract = new ethers.Contract(contractAddress, abi, signer);
        const tx = await contract.mintINFT(await signer.getAddress(), qrText);
        const receipt = await tx.wait();
        const newTokenId = receipt.events[0].args.tokenId.toString();
        setTokenId(newTokenId);
        webApp.showAlert(`iNFT claimed! Token ID: ${newTokenId}`);
        await updatePoints(newTokenId, contract);
      } catch (error: any) {
        webApp.showAlert('Error claiming iNFT: ' + error.message);
      } finally {
        setLoading(false);
      }
    });
  };

  const updatePoints = async (tokenId: string, contract: ethers.Contract) => {
    try {
      const points = await contract.loyaltyPoints(tokenId);
      setPoints(points.toNumber());
    } catch (error: any) {
      webApp.showAlert('Error fetching points: ' + error.message);
    }
  };

  const getRecommendation = async () => {
    try {
      const response = await fetch('https://your-api.com/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: webApp.initDataUnsafe.user?.id }),
      });
      const { drink }: { drink: string } = await response.json();
      webApp.showAlert(`Try our ${drink} today!`);
    } catch (error: any) {
      webApp.showAlert('Error getting recommendation: ' + error.message);
    }
  };

  return (
    <div className="app">
      <h1>XX Milk Tea</h1>
      <div className="card">
        <img src="/inft.png" alt="iNFT Card" />
        <p>{tokenId ? `Membership: XX Milk Tea #${tokenId}` : 'No iNFT yet'}</p>
        <p>Points: {points}</p>
      </div>
      <button onClick={claimINFT} disabled={loading}>
        {loading ? 'Claiming...' : 'Scan QR to Claim iNFT'}
      </button>
      <button onClick={async () => {
        if (tokenId) {
          const signer = await connectWallet();
          if (signer) {
            const contract = new ethers.Contract('0xYourContractAddress', abi, signer);
            await updatePoints(tokenId, contract);
          }
        }
      }} disabled={!tokenId}>
        Refresh Points
      </button>
      <button onClick={getRecommendation}>Get AI Recommendation</button>
    </div>
  );
};

export default App;