const { ethers } = require("hardhat");
const fs = require('fs');
const path = require('path');

/**
 * 本地网络 Uniswap V3 演示
 * 这个脚本演示了 Uniswap V3 集成的基本概念和流程
 */

async function main() {
    console.log("🚀 === Uniswap V3 本地演示 === 🚀");
    console.log("\n本演示将展示 Uniswap V3 集成的概念和流程");
    
    // 获取签名者
    const [deployer] = await ethers.getSigners();
    console.log("\n=== 账户信息 ===");
    console.log("部署者地址:", deployer.address);
    
    const ethBalance = await deployer.provider.getBalance(deployer.address);
    console.log("ETH 余额:", ethers.formatEther(ethBalance));
    
    // 检查网络
    const network = await ethers.provider.getNetwork();
    console.log("\n=== 网络信息 ===");
    console.log("当前网络:", network.name);
    console.log("Chain ID:", network.chainId.toString());
    
    // 检查代币部署状态
    console.log("\n=== 代币部署状态 ===");
    const deploymentPath = path.join(__dirname, '..', 'deployment-info.json');
    
    if (!fs.existsSync(deploymentPath)) {
        console.log("❌ 未找到代币部署信息");
        console.log("\n📋 请先部署 ERC20 代币:");
        if (network.chainId === 1337n || network.chainId === 31337n) {
            console.log("   npm run deploy:local");
        } else {
            console.log("   npm run deploy:sepolia");
        }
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
        
    } catch (error) {
        console.log("⚠️  无法连接到代币合约 (可能需要重新部署)");
        console.log("\n📋 建议操作:");
        if (network.chainId === 1337n || network.chainId === 31337n) {
            console.log("   1. 启动本地节点: npm run node");
            console.log("   2. 重新部署代币: npm run deploy:local");
        } else {
            console.log("   重新部署代币: npm run deploy:sepolia");
        }
        console.log("\n继续演示 Uniswap V3 概念...");
    }
    
    // Uniswap V3 概念说明
    console.log("\n=== Uniswap V3 核心概念 ===");
    console.log("\n🔄 自动做市商 (AMM):");
    console.log("   • 无需传统订单簿，通过算法自动定价");
    console.log("   • 流动性提供者存入代币对，获得手续费收益");
    console.log("   • 交易者可以随时进行代币交换");
    
    console.log("\n📊 集中流动性:");
    console.log("   • V3 允许在特定价格范围内提供流动性");
    console.log("   • 提高资本效率，相同资金获得更多收益");
    console.log("   • 流动性位置用 NFT 代表，可以转移和交易");
    
    console.log("\n💰 费率等级:");
    console.log("   • 0.05% (500): 稳定币对 (USDC/USDT)");
    console.log("   • 0.3% (3000): 标准代币对 (ETH/USDC)");
    console.log("   • 1% (10000): 异构代币对 (新代币/ETH)");
    
    console.log("\n=== Uniswap V3 集成流程 ===");
    console.log("\n1️⃣  准备阶段:");
    console.log("   • 部署 ERC20 代币合约 ✅");
    console.log("   • 准备足够的 ETH 和代币");
    console.log("   • 配置网络连接 (Sepolia 测试网)");
    
    console.log("\n2️⃣  创建资金池:");
    console.log("   • 调用 Factory 合约创建池子");
    console.log("   • 设置初始价格 (sqrtPriceX96)");
    console.log("   • 选择合适的费率等级");
    
    console.log("\n3️⃣  添加流动性:");
    console.log("   • 将 ETH 转换为 WETH");
    console.log("   • 授权代币给 Position Manager");
    console.log("   • 调用 mint 函数添加流动性");
    console.log("   • 获得 NFT 流动性位置");
    
    console.log("\n4️⃣  代币交换:");
    console.log("   • 授权代币给 Swap Router");
    console.log("   • 调用 exactInputSingle 执行交换");
    console.log("   • 设置滑点保护和截止时间");
    
    console.log("\n=== 关键合约地址 (Sepolia) ===");
    console.log("Factory:", "0x0227628f3F023bb0B980b67D528571c95c6DaC1c");
    console.log("Position Manager:", "0x1238536071E1c677A632429e3655c799b22cDA52");
    console.log("Swap Router:", "0x3bFA4769FB09eefC5a80d6E87c3B9C650f7Ae48E");
    console.log("Quoter:", "0xEd1f6473345F45b75F8179591dd5bA1888cf2FB3");
    console.log("WETH:", "0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14");
    
    console.log("\n=== 实际操作步骤 ===");
    
    if (network.chainId === 11155111n) {
        // Sepolia 网络
        console.log("\n🌐 当前在 Sepolia 测试网，可以直接操作:");
        console.log("\n1️⃣  创建资金池和添加流动性:");
        console.log("   npm run uniswap:deploy");
        
        console.log("\n2️⃣  测试资金池状态:");
        console.log("   npm run uniswap:test");
        
        console.log("\n3️⃣  执行代币交换:");
        console.log("   npm run uniswap:swap");
        
    } else {
        // 本地或其他网络
        console.log("\n🏠 当前在本地网络，需要配置 Sepolia 网络:");
        console.log("\n1️⃣  配置 hardhat.config.js:");
        console.log("   • 添加 Infura 项目 ID");
        console.log("   • 添加测试账户私钥");
        console.log("   • 确保账户有 Sepolia ETH");
        
        console.log("\n2️⃣  获取测试 ETH:");
        console.log("   • 访问 Sepolia 水龙头: https://sepoliafaucet.com/");
        console.log("   • 或使用 Alchemy 水龙头: https://sepoliafaucet.com/");
        
        console.log("\n3️⃣  部署到 Sepolia:");
        console.log("   npm run deploy:sepolia");
        
        console.log("\n4️⃣  创建 Uniswap V3 池子:");
        console.log("   npm run uniswap:deploy");
    }
    
    console.log("\n=== 代码示例 ===");
    console.log("\n📝 创建资金池的核心代码:");
    console.log(`
// 1. 连接到 Factory 合约
const factory = new ethers.Contract(FACTORY_ADDRESS, factoryABI, signer);

// 2. 创建并初始化池子
const createPoolTx = await positionManager.createAndInitializePoolIfNecessary(
    token0,
    token1,
    fee,
    sqrtPriceX96
);

// 3. 添加流动性
const mintParams = {
    token0: token0,
    token1: token1,
    fee: fee,
    tickLower: -887272,
    tickUpper: 887272,
    amount0Desired: amount0,
    amount1Desired: amount1,
    amount0Min: amount0Min,
    amount1Min: amount1Min,
    recipient: recipient,
    deadline: deadline
};

const mintTx = await positionManager.mint(mintParams);
`);
    
    console.log("\n📝 代币交换的核心代码:");
    console.log(`
// 1. 授权代币
await token.approve(SWAP_ROUTER_ADDRESS, amountIn);

// 2. 执行交换
const swapParams = {
    tokenIn: tokenIn,
    tokenOut: tokenOut,
    fee: fee,
    recipient: recipient,
    deadline: deadline,
    amountIn: amountIn,
    amountOutMinimum: amountOutMin,
    sqrtPriceLimitX96: 0
};

const swapTx = await swapRouter.exactInputSingle(swapParams);
`);
    
    console.log("\n=== 重要提示 ===");
    console.log("💡 价格计算: sqrtPriceX96 = sqrt(price) * 2^96");
    console.log("💡 代币顺序: token0 地址必须小于 token1 地址");
    console.log("💡 滑点保护: 设置合理的 amountOutMinimum");
    console.log("💡 Gas 优化: 批量操作可以节省 Gas 费用");
    
    console.log("\n=== 风险提醒 ===");
    console.log("⚠️  无常损失: 价格变动可能导致损失");
    console.log("⚠️  滑点风险: 大额交易可能影响价格");
    console.log("⚠️  智能合约风险: 代码漏洞可能导致资金损失");
    console.log("⚠️  流动性风险: 低流动性可能导致交易失败");
    
    console.log("\n🎉 === 演示完成 === 🎉");
    console.log("\n📚 详细文档: UNISWAP_V3_GUIDE.md");
    console.log("🔗 Uniswap V3 文档: https://docs.uniswap.org/protocol/introduction");
    console.log("🔗 Uniswap V3 App: https://app.uniswap.org/");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error("❌ 演示过程中发生错误:", error.message);
        process.exit(1);
    });