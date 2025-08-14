// frontend/components/Marketplace.tsx
import React, { useState } from "react";
import { useWallet } from "@aptos-labs/wallet-adapter-react";
import {
  createProject,
  fundCurrentMilestone,
  submitWork,
  approveMilestone,
} from "../utils/marketplace_abi";

export const Marketplace = () => {
  const { account } = useWallet();
  const [title, setTitle] = useState("");
  const [arbiter, setArbiter] = useState("");
  const [milestones, setMilestones] = useState<number[]>([]);
  const [clientAddr, setClientAddr] = useState("");
  const [uri, setUri] = useState("");
  const [txHash, setTxHash] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleCreateProject = async () => {
    if (!account) return;
    setLoading(true);
    try {
  const hash = await createProject(account, title, arbiter, milestones);
  setTxHash(hash.hash);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleFundMilestone = async () => {
    if (!account) return;
    setLoading(true);
    try {
  const hash = await fundCurrentMilestone(account);
  setTxHash(hash.hash);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitWork = async () => {
    if (!account) return;
    setLoading(true);
    try {
  const hash = await submitWork(account, clientAddr, uri);
  setTxHash(hash.hash);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async () => {
    if (!account) return;
    setLoading(true);
    try {
  const hash = await approveMilestone(account);
  setTxHash(hash.hash);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-lg font-bold">Freelance Marketplace</h2>

      {/* Create Project */}
      <input
        type="text"
        placeholder="Project Title"
        className="border p-2 rounded"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <input
        type="text"
        placeholder="Arbiter Address"
        className="border p-2 rounded"
        value={arbiter}
        onChange={(e) => setArbiter(e.target.value)}
      />
      <input
        type="text"
        placeholder="Milestones (comma separated)"
        className="border p-2 rounded"
        onChange={(e) =>
          setMilestones(e.target.value.split(",").map((v) => parseInt(v)))
        }
      />
      <button
        className="bg-blue-500 text-white p-2 rounded"
        onClick={handleCreateProject}
        disabled={loading}
      >
        {loading ? "Creating..." : "Create Project"}
      </button>

      {/* Fund Milestone */}
      <button
        className="bg-green-500 text-white p-2 rounded"
        onClick={handleFundMilestone}
        disabled={loading}
      >
        {loading ? "Funding..." : "Fund Current Milestone"}
      </button>

      {/* Submit Work */}
      <input
        type="text"
        placeholder="Client Address"
        className="border p-2 rounded"
        value={clientAddr}
        onChange={(e) => setClientAddr(e.target.value)}
      />
      <input
        type="text"
        placeholder="Work URI"
        className="border p-2 rounded"
        value={uri}
        onChange={(e) => setUri(e.target.value)}
      />
      <button
        className="bg-yellow-500 text-white p-2 rounded"
        onClick={handleSubmitWork}
        disabled={loading}
      >
        {loading ? "Submitting..." : "Submit Work"}
      </button>

      {/* Approve Milestone */}
      <button
        className="bg-purple-500 text-white p-2 rounded"
        onClick={handleApprove}
        disabled={loading}
      >
        {loading ? "Approving..." : "Approve Milestone"}
      </button>

      {txHash && <p className="text-green-500">Tx Hash: {txHash}</p>}
    </div>
  );
};
