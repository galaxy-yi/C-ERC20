const { ethers } = require("hardhat");
const fs = require('fs');
const path = require('path');

/**
 * Uniswap V3 完整流程演示
 * 这个脚本演示了从代币部署到在 Uniswap V3 上创建交易对的完整流程
 */

async function main() {
    console.log("🚀 === Uniswap V3 完整流程演示 === 🚀");
    console.log("\n本演示将展示以下步骤:");
    console.log("1. 检查代币部署状态");
    console.log("2. 验证网络和账户");
    console.log("3. 检查 Uniswap V3 部署状态");
    console.log("4. 提供下一步操作指南");
    
    // 获取签名者
    const [deployer] = await ethers.getSigners();
    console.log("\n=== 账户信息 ===");
    console.log("部署者地址:", deployer.address);
    
    const ethBalance = await deployer.provider.getBalance(deployer.address);
    console.log("ETH 余额:", ethers.formatEther(ethBalance));
    
    if (ethBalance < ethers.parseEther("0.1")) {
        console.log("⚠️  警告: ETH 余额较低，建议至少准备 0.1 ETH 用于 Gas 费用");
    }
    
    // 检查网络
    const network = await ethers.provider.getNetwork();
    console.log("\n=== 网络信息 ===");
    console.log("当前网络:", network.name);
    console.log("Chain ID:", network.chainId.toString());
    
    if (network.chainId !== 11155111n) {
        console.log("❌ 错误: 当前不是 Sepolia 测试网");
        console.log("请在 hardhat.config.js 中配置 Sepolia 网络并使用 --network sepolia 参数");
        return;
    }
    
    console.log("✅ 网络配置正确");
    
    // 检查代币部署状态
    console.log("\n=== 代币部署状态 ===");
    const deploymentPath = path.join(__dirname, '..', 'deployment-info.json');
    
    if (!fs.existsSync(deploymentPath)) {
        console.log("❌ 未找到代币部署信息");
        console.log("\n📋 请先部署 ERC20 代币:");
        console.log("   npm run deploy:sepolia");
        return;
    }
    
    const deploymentInfo = JSON.parse(fs.readFileSync(deploymentPath, 'utf8'));
    console.log("✅ 代币已部署");
    console.log("代币地址:", deploymentInfo.contractAddress);
    
    // 连接到代币合约并获取信息
    try {
        const MyToken = await ethers.getContractFactory("MyToken");
        const token = MyToken.attach(deploymentInfo.contractAddress);
        
        const tokenName = await token.name();
        const tokenSymbol = await token.symbol();
        const tokenDecimals = await token.decimals();
        const tokenBalance = await token.balanceOf(deployer.address);
        const totalSupply = await token.totalSupply();
        
        console.log("\n=== 代币信息 ===");
        console.log("名称:", tokenName);
        console.log("符号:", tokenSymbol);
        console.log("精度:", tokenDecimals.toString());
        console.log("总供应量:", ethers.formatUnits(totalSupply, tokenDecimals));
        console.log("您的余额:", ethers.formatUnits(tokenBalance, tokenDecimals));
        
        if (tokenBalance < ethers.parseUnits("1000", tokenDecimals)) {
            console.log("⚠️  警告: 代币余额较低，建议至少准备 1000 个代币用于添加流动性");
        }
        
    } catch (error) {
        console.log("❌ 无法连接到代币合约:", error.message);
        return;
    }
    
    // 检查 Uniswap V3 部署状态
    console.log("\n=== Uniswap V3 部署状态 ===");
    const uniswapInfoPath = path.join(__dirname, '..', 'deployment-info-uniswap.json');
    
    if (!fs.existsSync(uniswapInfoPath)) {
        console.log("❌ 未找到 Uniswap V3 部署信息");
        console.log("\n📋 下一步操作:");
        console.log("\n1️⃣  创建 Uniswap V3 资金池:");
        console.log("   npm run uniswap:deploy");
        console.log("\n   这将会:");
        console.log("   • 创建 TOKEN/WETH 交易对");
        console.log("   • 设置初始价格 (1 ETH = 2000 代币)");
        console.log("   • 添加初始流动性 (0.1 ETH + 200 代币)");
        console.log("   • 生成 NFT 流动性位置");
        
        console.log("\n2️⃣  测试资金池状态:");
        console.log("   npm run uniswap:test");
        
        console.log("\n3️⃣  执行代币交换:");
        console.log("   npm run uniswap:swap");
        
    } else {
        const uniswapInfo = JSON.parse(fs.readFileSync(uniswapInfoPath, 'utf8'));
        console.log("✅ Uniswap V3 资金池已部署");
        console.log("资金池地址:", uniswapInfo.poolAddress);
        console.log("费率等级:", uniswapInfo.fee / 10000, "%");
        console.log("部署时间:", new Date(uniswapInfo.deploymentTime).toLocaleString());
        
        console.log("\n📋 可用操作:");
        console.log("\n1️⃣  测试资金池状态:");
        console.log("   npm run uniswap:test");
        
        console.log("\n2️⃣  执行代币交换:");
        console.log("   npm run uniswap:swap");
        
        console.log("\n3️⃣  在 Uniswap 界面查看:");
        console.log("   https://app.uniswap.org/#/pool");
        
        console.log("\n4️⃣  在区块链浏览器查看:");
        console.log(`   https://sepolia.etherscan.io/address/${uniswapInfo.poolAddress}`);
    }
    
    // 显示重要的合约地址
    console.log("\n=== Uniswap V3 合约地址 (Sepolia) ===");
    console.log("Factory:", "0x0227628f3F023bb0B980b67D528571c95c6DaC1c");
    console.log("Position Manager:", "0x1238536071E1c677A632429e3655c799b22cDA52");
    console.log("Swap Router:", "0x3bFA4769FB09eefC5a80d6E87c3B9C650f7Ae48E");
    console.log("WETH:", "0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14");
    
    // 费率等级说明
    console.log("\n=== 费率等级说明 ===");
    console.log("• 0.05% (500): 稳定币对 (如 USDC/USDT)");
    console.log("• 0.3% (3000): 标准代币对 (如 ETH/USDC) - 默认使用");
    console.log("• 1% (10000): 异构代币对 (如新代币/ETH)");
    
    console.log("\n=== 重要提示 ===");
    console.log("💡 同一代币对可以在不同费率等级下创建多个池子");
    console.log("💡 流动性提供者将获得交易手续费收益");
    console.log("💡 Uniswap V3 支持集中流动性，可以设置价格范围");
    console.log("💡 本演示使用全范围流动性，适合初学者");
    
    console.log("\n=== 安全提醒 ===");
    console.log("⚠️  这是测试网环境，代币没有实际价值");
    console.log("⚠️  在主网部署前请进行充分测试");
    console.log("⚠️  注意滑点和无常损失风险");
    console.log("⚠️  保管好私钥和助记词");
    
    console.log("\n🎉 === 演示完成 === 🎉");
    console.log("\n📚 更多信息请查看: UNISWAP_V3_GUIDE.md");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error("❌ 演示过程中发生错误:", error.message);
        process.exit(1);
    });