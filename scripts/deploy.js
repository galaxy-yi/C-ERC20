const { ethers } = require("hardhat");
const fs = require('fs');

async function main() {
  console.log("开始部署 MyToken 合约...");

  // 获取部署者账户
  const [deployer] = await ethers.getSigners();
  console.log("部署账户:", deployer.address);
  console.log("账户余额:", ethers.formatEther(await ethers.provider.getBalance(deployer.address)), "ETH");

  // 代币参数
  const TOKEN_NAME = "MyToken";
  const TOKEN_SYMBOL = "MTK";
  const TOKEN_DECIMALS = 18;
  const INITIAL_SUPPLY = 1000000; // 1,000,000 tokens

  // 获取合约工厂
  const MyToken = await ethers.getContractFactory("MyToken");
  
  console.log("\n部署参数:");
  console.log("- 代币名称:", TOKEN_NAME);
  console.log("- 代币符号:", TOKEN_SYMBOL);
  console.log("- 代币精度:", TOKEN_DECIMALS);
  console.log("- 初始供应量:", INITIAL_SUPPLY.toLocaleString());

  // 部署合约
  console.log("\n正在部署合约...");
  const myToken = await MyToken.deploy(
    TOKEN_NAME,
    TOKEN_SYMBOL,
    TOKEN_DECIMALS,
    INITIAL_SUPPLY
  );

  // 等待部署完成
  await myToken.waitForDeployment();
  const contractAddress = await myToken.getAddress();

  console.log("\n✅ 合约部署成功!");
  console.log("合约地址:", contractAddress);
  console.log("交易哈希:", myToken.deploymentTransaction().hash);

  // 验证部署
  console.log("\n验证部署信息:");
  console.log("- 代币名称:", await myToken.name());
  console.log("- 代币符号:", await myToken.symbol());
  console.log("- 代币精度:", await myToken.decimals());
  console.log("- 总供应量:", ethers.formatUnits(await myToken.totalSupply(), TOKEN_DECIMALS));
  console.log("- 合约所有者:", await myToken.owner());
  console.log("- 部署者余额:", ethers.formatUnits(await myToken.balanceOf(deployer.address), TOKEN_DECIMALS));

  // 保存部署信息到文件
  const deploymentInfo = {
    contractAddress: contractAddress,
    deploymentTransaction: myToken.deploymentTransaction().hash,
    deployer: deployer.address,
    network: (await ethers.provider.getNetwork()).name,
    chainId: (await ethers.provider.getNetwork()).chainId.toString(),
    tokenName: TOKEN_NAME,
    tokenSymbol: TOKEN_SYMBOL,
    tokenDecimals: TOKEN_DECIMALS,
    initialSupply: INITIAL_SUPPLY,
    deploymentTime: new Date().toISOString()
  };


  fs.writeFileSync(
    'deployment-info.json',
    JSON.stringify(deploymentInfo, null, 2)
  );
  
  console.log("\n📄 部署信息已保存到 deployment-info.json");
  
  return {
    contract: myToken,
    address: contractAddress,
    deployer: deployer.address
  };
}

// 如果直接运行此脚本
if (require.main === module) {
  main()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error("❌ 部署失败:", error);
      process.exit(1);
    });
}

module.exports = main;