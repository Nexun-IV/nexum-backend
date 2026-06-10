import { ethers } from "ethers";

const ABI = [
  "event TransferCreated(uint256 indexed transferId, address indexed sender, uint256 grossAmount, string targetCurrency)",
  "event TransferClaimed(uint256 indexed transferId, address indexed agent)",
  "event TransferCompleted(uint256 indexed transferId, address indexed agent, uint256 netAmount)",
  "event TransferRefunded(uint256 indexed transferId, address indexed sender)",
  "event TransferDisputed(uint256 indexed transferId)",
  "function getTransfer(uint256 _id) view returns (tuple(address sender, address agent, uint256 grossAmount, uint256 netAmount, uint256 fee, string targetCurrency, string recipientDetails, uint256 createdAt, uint8 status))",
  "function getAgent(address _agent) view returns (tuple(bool registered, bool active, string name, string[] supportedCurrencies, uint256 totalSettled, uint256 stake))",
  "function getActiveAgents() view returns (address[])",
  "function quoteFee(uint256 _grossAmount) view returns (uint256 fee, uint256 net)",
  "function transferCounter() view returns (uint256)",
  "function platformFeeBps() view returns (uint256)",
];

export function getProvider() {
  const rpcUrl = process.env.RPC_URL || "http://127.0.0.1:8545";
  return new ethers.JsonRpcProvider(rpcUrl);
}

export function getContract(signerOrProvider?: ethers.Signer | ethers.Provider) {
  const address = process.env.CONTRACT_ADDRESS;
  if (!address) throw new Error("CONTRACT_ADDRESS not set");
  return new ethers.Contract(address, ABI, signerOrProvider || getProvider());
}
