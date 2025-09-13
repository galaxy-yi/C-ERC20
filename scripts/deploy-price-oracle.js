const { ethers } = require("hardhat");
const fs = require('fs');
const path = require('path');

async function main() {
    console.log("开始部署价格预言机合约...");
    
    // 获取部署者账户
    const [deployer] = await ethers.getSigners();
    console.log("部署者地址:", deployer.address);
    
    // 获取账户余额
    const balance = await ethers.provider.getBalance(deployer.address);
    console.log("账户余额:", ethers.formatEther(balance), "ETH");
    
    // Chainlink ETH/USD 价格预言机地址
    // 注意：这里使用的是模拟地址，在实际网络中需要使用真实的Chainlink预言机地址
    let priceFeedAddress;
    
    const network = await ethers.provider.getNetwork();
    console.log("当前网络:", network.name, "Chain ID:", network.chainId.toString());
    
    if (network.chainId === 1n) {
        // 以太坊主网
        priceFeedAddress = "0x5f4eC3Df9cbd43714FE2740f5E3616155c5b8419";
    } else if (network.chainId === 11155111n) {
        // Sepolia 测试网
        priceFeedAddress = "0x694AA1769357215DE4FAC081bf1f309aDC325306";
    } else {
        // 本地网络 - 部署一个模拟的价格预言机
        console.log("检测到本地网络，部署模拟价格预言机...");
        
        const MockV3Aggregator = await ethers.getContractFactory("MockV3Aggregator");
        const mockPriceFeed = await MockV3Aggregator.deploy(
            8, // decimals
            ethers.parseUnits("2000", 8) // 初始价格 $2000
        );
        await mockPriceFeed.waitForDeployment();
        
        priceFeedAddress = await mockPriceFeed.getAddress();
        console.log("模拟价格预言机地址:", priceFeedAddress);
    }
    
    console.log("使用价格预言机地址:", priceFeedAddress);
    
    // 部署价格预言机合约
    console.log("\n部署PriceOracle合约...");
    const PriceOracle = await ethers.getContractFactory("PriceOracle");
    const priceOracle = await PriceOracle.deploy(priceFeedAddress);
    await priceOracle.waitForDeployment();
    
    const priceOracleAddress = await priceOracle.getAddress();
    console.log("✅ PriceOracle合约部署成功!");
    console.log("合约地址:", priceOracleAddress);
    
    // 验证合约功能
    console.log("\n验证合约功能...");
    try {
        const [price, timestamp] = await priceOracle.getLatestPrice();
        const [description, decimals, version] = await priceOracle.getPriceFeedInfo();
        
        console.log("- 价格预言机描述:", description);
        console.log("- 价格精度:", decimals, "位小数");
        console.log("- 预言机版本:", version.toString());
        console.log("- 当前ETH价格:", ethers.formatUnits(price, decimals), "USD");
        console.log("- 价格更新时间:", new Date(Number(timestamp) * 1000).toLocaleString());
        
        // 测试格式化价格功能
        const formattedPrice = await priceOracle.formatPrice(price);
        console.log("- 格式化价格:", formattedPrice);
        
    } catch (error) {
        console.log("⚠️ 价格获取失败（可能是本地网络模拟数据）:", error.message);
    }
    
    // 保存部署信息
    const deploymentInfo = {
        network: network.name || "localhost",
        chainId: network.chainId.toString(),
        priceOracleAddress: priceOracleAddress,
        priceFeedAddress: priceFeedAddress,
        deployer: deployer.address,
        deploymentTx: priceOracle.deploymentTransaction()?.hash || "N/A",
        blockNumber: await ethers.provider.getBlockNumber(),
        timestamp: new Date().toISOString(),
        contractType: "PriceOracle"
    };
    
    const deploymentPath = path.join(__dirname, '..', 'deployment-info-price-oracle.json');
    fs.writeFileSync(deploymentPath, JSON.stringify(deploymentInfo, null, 2));
    console.log("\n部署信息已保存到:", deploymentPath);
    
    console.log("\n=== 使用说明 ===");
    console.log("1. 获取最新价格: priceOracle.getLatestPrice()");
    console.log("2. 获取预言机信息: priceOracle.getPriceFeedInfo()");
    console.log("3. 格式化价格显示: priceOracle.formatPrice(price)");
    console.log("4. 更新预言机地址: priceOracle.updatePriceFeed(newAddress) [仅所有者]");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });