const { ethers } = require("hardhat");

async function main() {
  console.log("Testing ethers object...");
  console.log("ethers:", typeof ethers);
  console.log("ethers.getSigners:", typeof ethers.getSigners);
  
  if (ethers && ethers.getSigners) {
    try {
      const signers = await ethers.getSigners();
      console.log("Signers count:", signers.length);
      console.log("First signer:", signers[0].address);
    } catch (error) {
      console.error("Error getting signers:", error.message);
    }
  } else {
    console.error("ethers.getSigners is not available");
  }
}

main().catch(console.error);