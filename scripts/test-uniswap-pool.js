const { ethers } = require("hardhat");
const fs = require('fs');
const path = require('path');

// Uniswap V3 合约地址 (Sepolia 测试网)
const UNISWAP_V3_ADDRESSES = {
    factory: "0x0227628f3F023bb0B980b67D528571c95c6DaC1c",
    swapRouter: "0x3bFA4769FB09eefC5a80d6E87c3B9C650f7Ae48E",
    quoter: "0xEd1f6473345F45b75F8179591dd5bA1888cf2FB3"
};

// WETH地址 (Sepolia)
const WETH_ADDRESS = "0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14";

async function main() {
    console.log("=== Uniswap V3 资金池测试 ===");
    
    // 获取签名者
    const [deployer] = await ethers.getSigners();
    console.log("测试者地址:", deployer.address);
    console.log("账户余额:", ethers.formatEther(await deployer.provider.getBalance(deployer.address)), "ETH");
    
    // 检查网络
    const network = await ethers.provider.getNetwork();
    console.log("当前网络:", network.name, "Chain ID:", network.chainId.toString());
    
    // 读取Uniswap部署信息
    const uniswapInfoPath = path.join(__dirname, '..', 'deployment-info-uniswap.json');
    if (!fs.existsSync(uniswapInfoPath)) {
        console.log("❌ 未找到Uniswap部署信息，请先运行 deploy-uniswap-pool.js");
        return;
    }
    
    const uniswapInfo = JSON.parse(fs.readFileSync(uniswapInfoPath, 'utf8'));
    
    console.log("\n=== 资金池信息 ===");
    console.log("代币地址:", uniswapInfo.tokenAddress);
    console.log("WETH地址:", uniswapInfo.wethAddress);
    console.log("资金池地址:", uniswapInfo.poolAddress);
    console.log("费率等级:", uniswapInfo.fee / 10000, "%");
    
    // 连接到合约
    const factoryABI = [
        "function getPool(address tokenA, address tokenB, uint24 fee) external view returns (address pool)"
    ];
    
    const poolABI = [
        "function token0() external view returns (address)",
        "function token1() external view returns (address)",
        "function fee() external view returns (uint24)",
        "function liquidity() external view returns (uint128)",
        "function slot0() external view returns (uint160 sqrtPriceX96, int24 tick, uint16 observationIndex, uint16 observationCardinality, uint16 observationCardinalityNext, uint8 feeProtocol, bool unlocked)"
    ];
    
    const factory = new ethers.Contract(UNISWAP_V3_ADDRESSES.factory, factoryABI, deployer);
    const pool = new ethers.Contract(uniswapInfo.poolAddress, poolABI, deployer);
    
    // 验证池子存在
    const poolAddress = await factory.getPool(uniswapInfo.token0, uniswapInfo.token1, uniswapInfo.fee);
    if (poolAddress === ethers.ZeroAddress) {
        console.log("❌ 资金池不存在");
        return;
    }
    
    console.log("✅ 资金池验证成功");
    
    // 获取池子状态
    console.log("\n=== 资金池状态 ===");
    
    try {
        const token0 = await pool.token0();
        const token1 = await pool.token1();
        const fee = await pool.fee();
        const liquidity = await pool.liquidity();
        const slot0 = await pool.slot0();
        
        console.log("Token0:", token0);
        console.log("Token1:", token1);
        console.log("费率:", fee.toString(), "(", fee / 10000, "% )");
        console.log("总流动性:", liquidity.toString());
        console.log("当前价格 (sqrtPriceX96):", slot0.sqrtPriceX96.toString());
        console.log("当前tick:", slot0.tick.toString());
        
        // 计算实际价格
        const sqrtPriceX96 = slot0.sqrtPriceX96;
        const price = (Number(sqrtPriceX96) / (2 ** 96)) ** 2;
        console.log("当前价格比率 (token1/token0):", price.toFixed(6));
        
        if (uniswapInfo.isTokenFirst) {
            console.log(`当前价格: 1 ${await getTokenSymbol(uniswapInfo.tokenAddress)} = ${price.toFixed(6)} WETH`);
        } else {
            console.log(`当前价格: 1 WETH = ${price.toFixed(6)} ${await getTokenSymbol(uniswapInfo.tokenAddress)}`);
        }
        
    } catch (error) {
        console.log("❌ 获取池子状态失败:", error.message);
    }
    
    // 检查代币余额
    console.log("\n=== 账户余额 ===");
    
    try {
        const MyToken = await ethers.getContractFactory("MyToken");
        const token = MyToken.attach(uniswapInfo.tokenAddress);
        
        const tokenBalance = await token.balanceOf(deployer.address);
        const tokenSymbol = await token.symbol();
        const tokenDecimals = await token.decimals();
        
        console.log(`${tokenSymbol} 余额:`, ethers.formatUnits(tokenBalance, tokenDecimals));
        
        // WETH余额
        const wethABI = ["function balanceOf(address account) external view returns (uint256)"];
        const weth = new ethers.Contract(WETH_ADDRESS, wethABI, deployer);
        const wethBalance = await weth.balanceOf(deployer.address);
        
        console.log("WETH 余额:", ethers.formatEther(wethBalance));
        console.log("ETH 余额:", ethers.formatEther(await deployer.provider.getBalance(deployer.address)));
        
    } catch (error) {
        console.log("❌ 获取余额失败:", error.message);
    }
    
    console.log("\n=== 测试完成 ===");
    console.log("\n💡 可用操作:");
    console.log("1. 在Uniswap界面查看您的资金池");
    console.log("2. 进行代币交换测试");
    console.log("3. 添加更多流动性");
    console.log("4. 监控交易活动和手续费收益");
    
    console.log("\n🔗 有用链接:");
    console.log(`- Uniswap V3 App: https://app.uniswap.org/#/pool`);
    console.log(`- Sepolia Etherscan: https://sepolia.etherscan.io/address/${uniswapInfo.poolAddress}`);
    console.log(`- 代币合约: https://sepolia.etherscan.io/address/${uniswapInfo.tokenAddress}`);
}

async function getTokenSymbol(tokenAddress) {
    try {
        const MyToken = await ethers.getContractFactory("MyToken");
        const token = MyToken.attach(tokenAddress);
        return await token.symbol();
    } catch {
        return "TOKEN";
    }
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });