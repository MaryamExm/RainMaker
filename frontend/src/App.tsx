import { useState, useEffect } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { formatUSDC, shortAddr } from "./utils";
import { parseEther } from "viem";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ABI = [
  { name: "deposit", type: "function", stateMutability: "payable", inputs: [], outputs: [] },
  { name: "rain", type: "function", stateMutability: "nonpayable", inputs: [], outputs: [] },
  { name: "setDropAmount", type: "function", stateMutability: "nonpayable", inputs: [{ name: "amount", type: "uint256" }], outputs: [] },
  { name: "getRecipients", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "address[]" }] },
  { name: "canRain", type: "function", stateMutability: "view", inputs: [{ name: "who", type: "address" }], outputs: [{ name: "", type: "bool" }] },
  { name: "dropAmount", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
  { name: "poolBalance", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
  { name: "totalDropped", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
  { name: "totalReceived", type: "function", stateMutability: "view", inputs: [{ name: "", type: "address" }], outputs: [{ name: "", type: "uint256" }] },
] as const;

const ACCENT = "#67e8f9";

export default function App() {
  const { address } = useAccount();
  const [deposit, setDeposit] = useState("0.1");
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();

  const { writeContract, isPending } = useWriteContract();
  const { isSuccess } = useWaitForTransactionReceipt({ hash: txHash });
  const { data: pool, refetch } = useReadContract({ address: ADDR, abi: ABI, functionName: "poolBalance" });
  const { data: drop } = useReadContract({ address: ADDR, abi: ABI, functionName: "dropAmount" });
  const { data: dropped } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalDropped" });
  const { data: recipients, refetch: refetchR } = useReadContract({ address: ADDR, abi: ABI, functionName: "getRecipients" });
  const { data: canRainNow } = useReadContract({ address: ADDR, abi: ABI, functionName: "canRain", args: address ? [address] : undefined, query: { enabled: !!address } });
  const { data: myTotal } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalReceived", args: address ? [address] : undefined, query: { enabled: !!address } });

  useEffect(() => { if (isSuccess) { refetch(); refetchR(); setTxHash(undefined); } }, [isSuccess]);

  const addrs = (recipients as string[]) ?? [];

  return (
    <div style={{ minHeight: "100vh", background: "#080b14" }}>
      <div style={{ maxWidth: 600, margin: "0 auto", padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: ACCENT }}>🌧️ RainMaker</div>
            <div style={{ fontSize: 12, color: "#64748b" }}>{addrs.length} recipients • {formatUSDC(dropped ?? BigInt(0))} USDC dropped total</div>
          </div>
          <ConnectButton />
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 20 }}>
          <div style={{ background: "#1e293b", borderRadius: 10, padding: 16, textAlign: "center" }}>
            <div style={{ fontSize: 11, color: "#64748b", marginBottom: 4 }}>Pool Balance</div>
            <div style={{ fontSize: 20, fontWeight: 700, color: ACCENT }}>{formatUSDC(pool ?? BigInt(0))}</div>
            <div style={{ fontSize: 11, color: "#475569" }}>USDC</div>
          </div>
          <div style={{ background: "#1e293b", borderRadius: 10, padding: 16, textAlign: "center" }}>
            <div style={{ fontSize: 11, color: "#64748b", marginBottom: 4 }}>Drop Amount</div>
            <div style={{ fontSize: 20, fontWeight: 700, color: ACCENT }}>{formatUSDC(drop ?? BigInt(0))}</div>
            <div style={{ fontSize: 11, color: "#475569" }}>per claim</div>
          </div>
        </div>

        {address && (
          <div style={{ background: "#1e293b", borderRadius: 12, padding: 18, marginBottom: 16 }}>
            <div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 12 }}>Your stats: <span style={{ color: ACCENT }}>{formatUSDC(myTotal ?? BigInt(0))} USDC</span> received</div>
            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "rain" }, { onSuccess: h => setTxHash(h) })} disabled={!canRainNow || isPending} style={{ flex: 1, padding: "10px 0", background: canRainNow ? ACCENT : "#334155", color: canRainNow ? "#000" : "#64748b", border: "none", borderRadius: 8, cursor: canRainNow ? "pointer" : "not-allowed", fontWeight: 700, fontSize: 14 }}>
                {isPending ? "Claiming..." : canRainNow ? "🌧️ Claim Rain Drop" : "⏳ Cooldown (1h)"}
              </button>
            </div>
          </div>
        )}

        <div style={{ background: "#1e293b", borderRadius: 12, padding: 18, marginBottom: 16 }}>
          <div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 10 }}>Deposit to pool</div>
          <div style={{ display: "flex", gap: 8 }}>
            <input value={deposit} onChange={e => setDeposit(e.target.value)} type="number" step="0.01" style={{ flex: 1, background: "#0f172a", border: "1px solid #334155", borderRadius: 6, padding: "8px 10px", color: "#e2e8f0", fontSize: 13 }} />
            <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "deposit", value: parseEther(deposit) }, { onSuccess: h => setTxHash(h) })} disabled={isPending} style={{ padding: "8px 18px", background: "#334155", color: "#e2e8f0", border: "none", borderRadius: 6, cursor: "pointer", fontSize: 13, fontWeight: 600 }}>Deposit</button>
          </div>
        </div>

        {addrs.length > 0 && (
          <div style={{ background: "#1e293b", borderRadius: 12, padding: 18 }}>
            <div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 10 }}>Rain recipients ({addrs.length})</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {addrs.slice(-20).map((a, i) => <span key={i} style={{ fontSize: 11, color: "#64748b", background: "#0f172a", padding: "3px 8px", borderRadius: 4 }}>{shortAddr(a)}</span>)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
