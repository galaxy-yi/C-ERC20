const { ethers } = require("hardhat");
const fs = require('fs');
const path = require('path');

async function main() {
    console.log("=== 价格预言机功能测试 ===");
    
    // 读取部署信息
    const deploymentPath = path.join(__dirname, '..', 'deployment-info-price-oracle.json');
    if (!fs.existsSync(deploymentPath)) {
        throw new Error("未找到价格预言机部署信息，请先运行 deploy-price-oracle.js");
    }
    
    const deploymentInfo = JSON.parse(fs.readFileSync(deploymentPath, 'utf8'));
    const priceOracleAddress = deploymentInfo.priceOracleAddress;
    const mockPriceFeedAddress = deploymentInfo.priceFeedAddress;
    
    console.log("价格预言机地址:", priceOracleAddress);
    console.log("模拟价格源地址:", mockPriceFeedAddress);
    
    // 获取签名者
    const [deployer] = await ethers.getSigners();
    console.log("操作者地址:", deployer.address);
    
    // 连接到合约
    const PriceOracle = await ethers.getContractFactory("PriceOracle");
    const priceOracle = PriceOracle.attach(priceOracleAddress);
    
    const MockV3Aggregator = await ethers.getContractFactory("MockV3Aggregator");
    const mockPriceFeed = MockV3Aggregator.attach(mockPriceFeedAddress);
    
    console.log("\n=== 测试1: 获取当前价格 ===");
    try {
        const [price, timestamp] = await priceOracle.getLatestPrice();
        const [description, decimals, version] = await priceOracle.getPriceFeedInfo();
        const formattedPrice = await priceOracle.formatPrice(price);
        
        console.log("- 价格预言机描述:", description);
        console.log("- 价格精度:", decimals.toString(), "位小数");
        console.log("- 预言机版本:", version.toString());
        console.log("- 原始价格:", price.toString());
        console.log("- 格式化价格:", formattedPrice);
        console.log("- 价格(USD):", ethers.formatUnits(price, decimals));
        console.log("- 更新时间:", new Date(Number(timestamp) * 1000).toLocaleString());
    } catch (error) {
        console.error("获取价格失败:", error.message);
    }
    
    console.log("\n=== 测试2: 更新价格 ===");
    try {
        // 模拟价格变化：从 $2000 更新到 $2150
        const newPrice = ethers.parseUnits("2150", 8); // 8位小数
        console.log("更新价格到:", ethers.formatUnits(newPrice, 8), "USD");
        
        const updateTx = await mockPriceFeed.updateAnswer(newPrice);
        await updateTx.wait();
        console.log("价格更新交易哈希:", updateTx.hash);
        
        // 获取更新后的价格
        const [updatedPrice, updatedTimestamp] = await priceOracle.getLatestPrice();
        const updatedFormattedPrice = await priceOracle.formatPrice(updatedPrice);
        
        console.log("- 新价格:", updatedFormattedPrice);
        console.log("- 新价格(USD):", ethers.formatUnits(updatedPrice, 8));
        console.log("- 更新时间:", new Date(Number(updatedTimestamp) * 1000).toLocaleString());
        
    } catch (error) {
        console.error("更新价格失败:", error.message);
    }
    
    console.log("\n=== 测试3: 价格历史记录 ===");
    try {
        // 再次更新价格
        const anotherPrice = ethers.parseUnits("1980", 8);
        console.log("再次更新价格到:", ethers.formatUnits(anotherPrice, 8), "USD");
        
        const updateTx2 = await mockPriceFeed.updateAnswer(anotherPrice);
        await updateTx2.wait();
        
        // 获取历史价格（第1轮和第2轮）
        console.log("\n历史价格记录:");
        for (let roundId = 1; roundId <= 3; roundId++) {
            try {
                const [historicalPrice, historicalTimestamp] = await priceOracle.getHistoricalPrice(roundId);
                const historicalFormatted = await priceOracle.formatPrice(historicalPrice);
                
                console.log(`- 第${roundId}轮: ${historicalFormatted} (${new Date(Number(historicalTimestamp) * 1000).toLocaleString()})`);
            } catch (error) {
                console.log(`- 第${roundId}轮: 数据不存在`);
            }
        }
        
    } catch (error) {
        console.error("获取历史价格失败:", error.message);
    }
    
    console.log("\n=== 测试4: 合约信息 ===");
    try {
        const currentPriceFeedAddress = await priceOracle.getPriceFeedAddress();
        const owner = await priceOracle.owner();
        
        console.log("- 当前价格源地址:", currentPriceFeedAddress);
        console.log("- 合约所有者:", owner);
        console.log("- 是否为所有者:", owner.toLowerCase() === deployer.address.toLowerCase());
        
    } catch (error) {
        console.error("获取合约信息失败:", error.message);
    }
    
    console.log("\n=== 测试5: 格式化价格功能 ===");
    try {
        const testPrices = [
            ethers.parseUnits("1", 8),      // $1.00
            ethers.parseUnits("1.5", 8),    // $1.50
            ethers.parseUnits("1234.56", 8), // $1234.56
            ethers.parseUnits("50000", 8),   // $50000.00
        ];
        
        console.log("价格格式化测试:");
        for (const testPrice of testPrices) {
            const formatted = await priceOracle.formatPrice(testPrice);
            const decimal = ethers.formatUnits(testPrice, 8);
            console.log(`- ${decimal} USD -> ${formatted}`);
        }
        
    } catch (error) {
        console.error("价格格式化测试失败:", error.message);
    }
    
    console.log("\n=== 测试完成 ===");
    console.log("\n💡 提示:");
    console.log("1. 在区块链浏览器中点击 '💰 获取 ETH 价格' 按钮查看实时价格");
    console.log("2. 可以通过 mockPriceFeed.updateAnswer() 模拟价格变化");
    console.log("3. 在生产环境中，价格会由 Chainlink 网络自动更新");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });