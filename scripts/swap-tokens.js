const { ethers } = require("hardhat");
const fs = require('fs');
const path = require('path');

// Uniswap V3 合约地址 (Sepolia 测试网)
const SWAP_ROUTER_ADDRESS = "0x3bFA4769FB09eefC5a80d6E87c3B9C650f7Ae48E";
const QUOTER_ADDRESS = "0xEd1f6473345F45b75F8179591dd5bA1888cf2FB3";
const WETH_ADDRESS = "0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14";

async function main() {
    console.log("=== Uniswap V3 代币交换演示 ===");
    
    // 获取签名者
    const [deployer] = await ethers.getSigners();
    console.log("交易者地址:", deployer.address);
    console.log("账户余额:", ethers.formatEther(await deployer.provider.getBalance(deployer.address)), "ETH");
    
    // 读取Uniswap部署信息
    const uniswapInfoPath = path.join(__dirname, '..', 'deployment-info-uniswap.json');
    if (!fs.existsSync(uniswapInfoPath)) {
        console.log("❌ 未找到Uniswap部署信息，请先运行 deploy-uniswap-pool.js");
        return;
    }
    
    const uniswapInfo = JSON.parse(fs.readFileSync(uniswapInfoPath, 'utf8'));
    
    console.log("\n=== 交易对信息 ===");
    console.log("代币地址:", uniswapInfo.tokenAddress);
    console.log("WETH地址:", uniswapInfo.wethAddress);
    console.log("资金池地址:", uniswapInfo.poolAddress);
    console.log("费率等级:", uniswapInfo.fee / 10000, "%");
    
    // 连接到合约
    const MyToken = await ethers.getContractFactory("MyToken");
    const token = MyToken.attach(uniswapInfo.tokenAddress);
    
    const tokenSymbol = await token.symbol();
    const tokenDecimals = await token.decimals();
    
    console.log("代币符号:", tokenSymbol);
    console.log("代币精度:", tokenDecimals.toString());
    
    // Quoter合约ABI (用于获取报价)
    const quoterABI = [
        "function quoteExactInputSingle(address tokenIn, address tokenOut, uint24 fee, uint256 amountIn, uint160 sqrtPriceLimitX96) external returns (uint256 amountOut)"
    ];
    
    // SwapRouter合约ABI (用于执行交换)
    const swapRouterABI = [
        "function exactInputSingle((address tokenIn, address tokenOut, uint24 fee, address recipient, uint256 deadline, uint256 amountIn, uint256 amountOutMinimum, uint160 sqrtPriceLimitX96)) external payable returns (uint256 amountOut)"
    ];
    
    // WETH合约ABI
    const wethABI = [
        "function deposit() external payable",
        "function withdraw(uint256 amount) external",
        "function balanceOf(address account) external view returns (uint256)",
        "function approve(address spender, uint256 amount) external returns (bool)"
    ];
    
    const quoter = new ethers.Contract(QUOTER_ADDRESS, quoterABI, deployer);
    const swapRouter = new ethers.Contract(SWAP_ROUTER_ADDRESS, swapRouterABI, deployer);
    const weth = new ethers.Contract(WETH_ADDRESS, wethABI, deployer);
    
    // 检查当前余额
    console.log("\n=== 当前余额 ===");
    const tokenBalance = await token.balanceOf(deployer.address);
    const wethBalance = await weth.balanceOf(deployer.address);
    const ethBalance = await deployer.provider.getBalance(deployer.address);
    
    console.log(`${tokenSymbol} 余额:`, ethers.formatUnits(tokenBalance, tokenDecimals));
    console.log("WETH 余额:", ethers.formatEther(wethBalance));
    console.log("ETH 余额:", ethers.formatEther(ethBalance));
    
    // 选择交换方向和数量
    const swapAmount = ethers.parseEther("0.01"); // 0.01 ETH worth
    
    console.log("\n=== 交换演示: ETH -> ", tokenSymbol, " ===");
    console.log("交换数量:", ethers.formatEther(swapAmount), "ETH");
    
    try {
        // 首先将ETH转换为WETH
        if (wethBalance < swapAmount) {
            console.log("\n将ETH转换为WETH...");
            const depositTx = await weth.deposit({ value: swapAmount });
            await depositTx.wait();
            console.log("✅ ETH转换为WETH成功，交易哈希:", depositTx.hash);
        }
        
        // 授权WETH给SwapRouter
        console.log("\n授权WETH给SwapRouter...");
        const wethAllowance = await weth.allowance(deployer.address, SWAP_ROUTER_ADDRESS);
        if (wethAllowance < swapAmount) {
            const approveTx = await weth.approve(SWAP_ROUTER_ADDRESS, swapAmount);
            await approveTx.wait();
            console.log("✅ WETH授权成功，交易哈希:", approveTx.hash);
        }
        
        // 获取交换报价
        console.log("\n获取交换报价...");
        
        // 注意：quoter的调用可能会revert，我们需要用staticCall
        let expectedOutput;
        try {
            expectedOutput = await quoter.quoteExactInputSingle.staticCall(
                WETH_ADDRESS,
                uniswapInfo.tokenAddress,
                uniswapInfo.fee,
                swapAmount,
                0 // sqrtPriceLimitX96 = 0 表示没有价格限制
            );
            
            console.log("预期获得:", ethers.formatUnits(expectedOutput, tokenDecimals), tokenSymbol);
            
        } catch (error) {
            console.log("❌ 获取报价失败:", error.message);
            console.log("可能原因: 流动性不足或价格影响过大");
            return;
        }
        
        // 设置最小输出数量 (5%滑点保护)
        const minAmountOut = expectedOutput * 95n / 100n;
        console.log("最小接受数量:", ethers.formatUnits(minAmountOut, tokenDecimals), tokenSymbol);
        
        // 执行交换
        console.log("\n执行交换...");
        
        const swapParams = {
            tokenIn: WETH_ADDRESS,
            tokenOut: uniswapInfo.tokenAddress,
            fee: uniswapInfo.fee,
            recipient: deployer.address,
            deadline: Math.floor(Date.now() / 1000) + 3600, // 1小时后过期
            amountIn: swapAmount,
            amountOutMinimum: minAmountOut,
            sqrtPriceLimitX96: 0
        };
        
        const swapTx = await swapRouter.exactInputSingle(swapParams);
        const receipt = await swapTx.wait();
        
        console.log("✅ 交换成功！");
        console.log("交易哈希:", swapTx.hash);
        console.log("Gas使用量:", receipt.gasUsed.toString());
        
        // 检查交换后余额
        console.log("\n=== 交换后余额 ===");
        const newTokenBalance = await token.balanceOf(deployer.address);
        const newWethBalance = await weth.balanceOf(deployer.address);
        
        const tokenReceived = newTokenBalance - tokenBalance;
        const wethUsed = wethBalance - newWethBalance;
        
        console.log(`${tokenSymbol} 余额:`, ethers.formatUnits(newTokenBalance, tokenDecimals));
        console.log("WETH 余额:", ethers.formatEther(newWethBalance));
        console.log("\n=== 交换结果 ===");
        console.log("使用WETH:", ethers.formatEther(wethUsed));
        console.log(`获得${tokenSymbol}:`, ethers.formatUnits(tokenReceived, tokenDecimals));
        
        // 计算实际汇率
        const actualRate = Number(ethers.formatUnits(tokenReceived, tokenDecimals)) / Number(ethers.formatEther(wethUsed));
        console.log(`实际汇率: 1 WETH = ${actualRate.toFixed(4)} ${tokenSymbol}`);
        
    } catch (error) {
        console.log("❌ 交换失败:", error.message);
        
        if (error.message.includes("STF")) {
            console.log("可能原因: 流动性不足 (STF = Swap To Foundation)");
        } else if (error.message.includes("Too little received")) {
            console.log("可能原因: 滑点过大，接收到的代币少于最小要求");
        } else if (error.message.includes("Too much requested")) {
            console.log("可能原因: 请求的输入数量过大");
        }
    }
    
    console.log("\n=== 交换演示完成 ===");
    console.log("\n💡 提示:");
    console.log("1. 可以尝试反向交换 (代币 -> ETH)");
    console.log("2. 调整交换数量测试不同的价格影响");
    console.log("3. 添加更多流动性可以减少滑点");
    console.log("4. 在Uniswap界面查看交易历史");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });