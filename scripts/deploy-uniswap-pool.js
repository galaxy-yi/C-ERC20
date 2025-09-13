const { ethers } = require("hardhat");
const fs = require('fs');
const path = require('path');

// Uniswap V3 合约地址 (Sepolia 测试网)
const UNISWAP_V3_ADDRESSES = {
    factory: "0x0227628f3F023bb0B980b67D528571c95c6DaC1c",
    positionManager: "0x1238536071E1c677A632429e3655c799b22cDA52",
    swapRouter: "0x3bFA4769FB09eefC5a80d6E87c3B9C650f7Ae48E",
    quoter: "0xEd1f6473345F45b75F8179591dd5bA1888cf2FB3"
};

// WETH地址 (Sepolia)
const WETH_ADDRESS = "0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14";

// 费率等级
const FEE_TIERS = {
    LOW: 500,      // 0.05%
    MEDIUM: 3000,  // 0.3%
    HIGH: 10000    // 1%
};

async function main() {
    console.log("=== Uniswap V3 资金池创建和流动性添加 ===");
    
    // 获取签名者
    const [deployer] = await ethers.getSigners();
    console.log("部署者地址:", deployer.address);
    console.log("账户余额:", ethers.formatEther(await deployer.provider.getBalance(deployer.address)), "ETH");
    
    // 检查网络
    const network = await ethers.provider.getNetwork();
    console.log("当前网络:", network.name, "Chain ID:", network.chainId.toString());
    
    if (network.chainId !== 11155111n) {
        console.log("⚠️  警告: 当前不是Sepolia测试网，请确认网络配置");
    }
    
    // 读取已部署的代币信息
    const deploymentPath = path.join(__dirname, '..', 'deployment-info.json');
    if (!fs.existsSync(deploymentPath)) {
        throw new Error("未找到代币部署信息，请先部署ERC20代币");
    }
    
    const deploymentInfo = JSON.parse(fs.readFileSync(deploymentPath, 'utf8'));
    const tokenAddress = deploymentInfo.contractAddress;
    
    console.log("\n=== 代币信息 ===");
    console.log("代币地址:", tokenAddress);
    
    // 连接到代币合约
    const MyToken = await ethers.getContractFactory("MyToken");
    const token = MyToken.attach(tokenAddress);
    
    const tokenName = await token.name();
    const tokenSymbol = await token.symbol();
    const tokenDecimals = await token.decimals();
    const tokenBalance = await token.balanceOf(deployer.address);
    
    console.log("代币名称:", tokenName);
    console.log("代币符号:", tokenSymbol);
    console.log("代币精度:", tokenDecimals.toString());
    console.log("持有余额:", ethers.formatUnits(tokenBalance, tokenDecimals));
    
    // 连接到Uniswap V3合约
    console.log("\n=== 连接Uniswap V3合约 ===");
    
    // Factory合约ABI (简化版)
    const factoryABI = [
        "function createPool(address tokenA, address tokenB, uint24 fee) external returns (address pool)",
        "function getPool(address tokenA, address tokenB, uint24 fee) external view returns (address pool)"
    ];
    
    // Position Manager合约ABI (简化版)
    const positionManagerABI = [
        "function createAndInitializePoolIfNecessary(address token0, address token1, uint24 fee, uint160 sqrtPriceX96) external payable returns (address pool)",
        "function mint((address token0, address token1, uint24 fee, int24 tickLower, int24 tickUpper, uint256 amount0Desired, uint256 amount1Desired, uint256 amount0Min, uint256 amount1Min, address recipient, uint256 deadline)) external payable returns (uint256 tokenId, uint128 liquidity, uint256 amount0, uint256 amount1)",
        "function positions(uint256 tokenId) external view returns (uint96 nonce, address operator, address token0, address token1, uint24 fee, int24 tickLower, int24 tickUpper, uint128 liquidity, uint256 feeGrowthInside0LastX128, uint256 feeGrowthInside1LastX128, uint128 tokensOwed0, uint128 tokensOwed1)"
    ];
    
    // WETH合约ABI
    const wethABI = [
        "function deposit() external payable",
        "function withdraw(uint256 amount) external",
        "function balanceOf(address account) external view returns (uint256)",
        "function approve(address spender, uint256 amount) external returns (bool)"
    ];
    
    const factory = new ethers.Contract(UNISWAP_V3_ADDRESSES.factory, factoryABI, deployer);
    const positionManager = new ethers.Contract(UNISWAP_V3_ADDRESSES.positionManager, positionManagerABI, deployer);
    const weth = new ethers.Contract(WETH_ADDRESS, wethABI, deployer);
    
    console.log("Factory地址:", UNISWAP_V3_ADDRESSES.factory);
    console.log("Position Manager地址:", UNISWAP_V3_ADDRESSES.positionManager);
    console.log("WETH地址:", WETH_ADDRESS);
    
    // 确定代币顺序 (token0 < token1)
    const token0 = tokenAddress.toLowerCase() < WETH_ADDRESS.toLowerCase() ? tokenAddress : WETH_ADDRESS;
    const token1 = tokenAddress.toLowerCase() < WETH_ADDRESS.toLowerCase() ? WETH_ADDRESS : tokenAddress;
    const isTokenFirst = tokenAddress.toLowerCase() < WETH_ADDRESS.toLowerCase();
    
    console.log("\n=== 代币对信息 ===");
    console.log("Token0 (较小地址):", token0);
    console.log("Token1 (较大地址):", token1);
    console.log("我们的代币是Token0:", isTokenFirst);
    
    // 选择费率等级
    const selectedFee = FEE_TIERS.MEDIUM; // 使用0.3%费率
    console.log("选择费率等级:", selectedFee / 10000, "% (", selectedFee, ")");
    
    // 检查池子是否已存在
    console.log("\n=== 检查资金池状态 ===");
    const existingPool = await factory.getPool(token0, token1, selectedFee);
    
    if (existingPool === ethers.ZeroAddress) {
        console.log("资金池不存在，需要创建新池子");
        
        // 计算初始价格 (假设1 ETH = 2000 代币)
        // sqrtPriceX96 = sqrt(price) * 2^96
        // price = token1/token0 的比率
        let price, sqrtPriceX96;
        
        if (isTokenFirst) {
            // 我们的代币是token0，WETH是token1
            // 1 WETH = 2000 代币，所以 price = 2000
            price = 2000;
            sqrtPriceX96 = BigInt(Math.floor(Math.sqrt(price) * (2 ** 96)));
        } else {
            // WETH是token0，我们的代币是token1
            // 1 代币 = 0.0005 WETH，所以 price = 0.0005
            price = 0.0005;
            sqrtPriceX96 = BigInt(Math.floor(Math.sqrt(price) * (2 ** 96)));
        }
        
        console.log("设置初始价格比率:", price);
        console.log("sqrtPriceX96:", sqrtPriceX96.toString());
        
        // 创建并初始化池子
        console.log("\n创建资金池...");
        const createPoolTx = await positionManager.createAndInitializePoolIfNecessary(
            token0,
            token1,
            selectedFee,
            sqrtPriceX96
        );
        
        await createPoolTx.wait();
        console.log("✅ 资金池创建成功，交易哈希:", createPoolTx.hash);
        
        // 获取新创建的池子地址
        const newPoolAddress = await factory.getPool(token0, token1, selectedFee);
        console.log("新池子地址:", newPoolAddress);
        
    } else {
        console.log("资金池已存在，地址:", existingPool);
    }
    
    // 准备添加流动性
    console.log("\n=== 准备添加流动性 ===");
    
    // 将ETH转换为WETH
    const ethAmount = ethers.parseEther("0.1"); // 0.1 ETH
    const tokenAmount = ethers.parseUnits("200", tokenDecimals); // 200 代币
    
    console.log("准备存入WETH:", ethers.formatEther(ethAmount), "ETH");
    console.log("准备使用代币:", ethers.formatUnits(tokenAmount, tokenDecimals), tokenSymbol);
    
    // 检查WETH余额
    const wethBalance = await weth.balanceOf(deployer.address);
    console.log("当前WETH余额:", ethers.formatEther(wethBalance));
    
    if (wethBalance < ethAmount) {
        console.log("WETH余额不足，正在存入ETH...");
        const depositTx = await weth.deposit({ value: ethAmount });
        await depositTx.wait();
        console.log("✅ ETH存入成功，交易哈希:", depositTx.hash);
    }
    
    // 检查代币余额
    if (tokenBalance < tokenAmount) {
        throw new Error(`代币余额不足，需要至少 ${ethers.formatUnits(tokenAmount, tokenDecimals)} ${tokenSymbol}`);
    }
    
    // 授权代币给Position Manager
    console.log("\n=== 授权代币 ===");
    
    // 检查代币授权
    const tokenAllowance = await token.allowance(deployer.address, UNISWAP_V3_ADDRESSES.positionManager);
    if (tokenAllowance < tokenAmount) {
        console.log("授权代币给Position Manager...");
        const approveTx = await token.approve(UNISWAP_V3_ADDRESSES.positionManager, tokenAmount);
        await approveTx.wait();
        console.log("✅ 代币授权成功，交易哈希:", approveTx.hash);
    }
    
    // 检查WETH授权
    const wethAllowance = await weth.allowance(deployer.address, UNISWAP_V3_ADDRESSES.positionManager);
    if (wethAllowance < ethAmount) {
        console.log("授权WETH给Position Manager...");
        const approveWethTx = await weth.approve(UNISWAP_V3_ADDRESSES.positionManager, ethAmount);
        await approveWethTx.wait();
        console.log("✅ WETH授权成功，交易哈希:", approveWethTx.hash);
    }
    
    // 设置价格范围 (全范围流动性)
    const tickLower = -887272; // 最小tick
    const tickUpper = 887272;  // 最大tick
    
    console.log("\n=== 添加流动性 ===");
    console.log("价格范围: 全范围 (", tickLower, "到", tickUpper, ")");
    
    // 准备mint参数
    const amount0Desired = isTokenFirst ? tokenAmount : ethAmount;
    const amount1Desired = isTokenFirst ? ethAmount : tokenAmount;
    const amount0Min = amount0Desired * 95n / 100n; // 5%滑点保护
    const amount1Min = amount1Desired * 95n / 100n;
    
    const mintParams = {
        token0: token0,
        token1: token1,
        fee: selectedFee,
        tickLower: tickLower,
        tickUpper: tickUpper,
        amount0Desired: amount0Desired,
        amount1Desired: amount1Desired,
        amount0Min: amount0Min,
        amount1Min: amount1Min,
        recipient: deployer.address,
        deadline: Math.floor(Date.now() / 1000) + 3600 // 1小时后过期
    };
    
    console.log("Mint参数:");
    console.log("- Token0期望数量:", ethers.formatUnits(amount0Desired, isTokenFirst ? tokenDecimals : 18));
    console.log("- Token1期望数量:", ethers.formatUnits(amount1Desired, isTokenFirst ? 18 : tokenDecimals));
    console.log("- Token0最小数量:", ethers.formatUnits(amount0Min, isTokenFirst ? tokenDecimals : 18));
    console.log("- Token1最小数量:", ethers.formatUnits(amount1Min, isTokenFirst ? 18 : tokenDecimals));
    
    // 添加流动性
    console.log("\n正在添加流动性...");
    const mintTx = await positionManager.mint(mintParams);
    const receipt = await mintTx.wait();
    
    console.log("✅ 流动性添加成功！");
    console.log("交易哈希:", mintTx.hash);
    console.log("Gas使用量:", receipt.gasUsed.toString());
    
    // 解析事件获取tokenId
    const transferEvents = receipt.logs.filter(log => {
        try {
            const parsed = positionManager.interface.parseLog(log);
            return parsed && parsed.name === 'Transfer';
        } catch {
            return false;
        }
    });
    
    if (transferEvents.length > 0) {
        const transferEvent = positionManager.interface.parseLog(transferEvents[transferEvents.length - 1]);
        const tokenId = transferEvent.args.tokenId;
        console.log("NFT Token ID:", tokenId.toString());
        
        // 获取位置信息
        try {
            const position = await positionManager.positions(tokenId);
            console.log("\n=== 流动性位置信息 ===");
            console.log("流动性数量:", position.liquidity.toString());
            console.log("价格范围:", position.tickLower, "到", position.tickUpper);
        } catch (error) {
            console.log("获取位置信息失败:", error.message);
        }
    }
    
    // 保存部署信息
    const uniswapInfo = {
        network: network.name,
        chainId: network.chainId.toString(),
        tokenAddress: tokenAddress,
        wethAddress: WETH_ADDRESS,
        poolAddress: await factory.getPool(token0, token1, selectedFee),
        fee: selectedFee,
        token0: token0,
        token1: token1,
        isTokenFirst: isTokenFirst,
        deploymentTime: new Date().toISOString(),
        transactionHash: mintTx.hash
    };
    
    const uniswapInfoPath = path.join(__dirname, '..', 'deployment-info-uniswap.json');
    fs.writeFileSync(uniswapInfoPath, JSON.stringify(uniswapInfo, null, 2));
    
    console.log("\n=== 部署完成 ===");
    console.log("📄 Uniswap部署信息已保存到:", uniswapInfoPath);
    console.log("\n🎉 恭喜！您的代币现在可以在Uniswap V3上交易了！");
    console.log("\n📋 重要信息:");
    console.log("- 代币地址:", tokenAddress);
    console.log("- 资金池地址:", uniswapInfo.poolAddress);
    console.log("- 费率等级:", selectedFee / 10000, "%");
    console.log("- 交易对:", `${tokenSymbol}/WETH`);
    
    console.log("\n💡 下一步:");
    console.log("1. 在Uniswap界面导入您的代币地址进行交易");
    console.log("2. 可以通过增加更多流动性来提高交易深度");
    console.log("3. 监控交易量和手续费收益");
    console.log("4. 考虑在其他费率等级创建额外的池子");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });