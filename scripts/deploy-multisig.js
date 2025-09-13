const { ethers, upgrades } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
    console.log("=== 部署多签钱包和升级MyToken合约 ===");
    
    const [deployer, owner1, owner2, owner3] = await ethers.getSigners();
    console.log("部署者地址:", deployer.address);
    console.log("部署者余额:", ethers.formatEther(await ethers.provider.getBalance(deployer.address)), "ETH");
    
    // 多签钱包的所有者地址（至少需要3个地址）
    const multiSigOwners = [
        deployer.address,
        owner1.address,
        owner2.address,
        owner3.address
    ];
    
    // 需要的确认数量（例如：4个所有者中需要3个确认）
    const requiredConfirmations = 3;
    
    console.log("\n=== 部署多签钱包 ===");
    console.log("多签钱包所有者:", multiSigOwners);
    console.log("需要确认数量:", requiredConfirmations);
    
    // 部署多签钱包
    const MultiSigWallet = await ethers.getContractFactory("MultiSigWallet");
    const multiSigWallet = await MultiSigWallet.deploy(multiSigOwners, requiredConfirmations);
    await multiSigWallet.waitForDeployment();
    
    const multiSigAddress = await multiSigWallet.getAddress();
    console.log("多签钱包地址:", multiSigAddress);
    
    // 读取现有的部署信息
    const deploymentInfoPath = path.join(__dirname, "..", "deployment-info-upgradeable.json");
    let deploymentInfo;
    
    try {
        const data = fs.readFileSync(deploymentInfoPath, "utf8");
        deploymentInfo = JSON.parse(data);
        console.log("\n=== 读取现有合约信息 ===");
        console.log("代理合约地址:", deploymentInfo.proxyAddress);
        console.log("当前版本:", deploymentInfo.version);
    } catch (error) {
        console.error("无法读取部署信息文件:", error.message);
        return;
    }
    
    console.log("\n=== 升级合约到v2.0.0 ===");
    
    // 先升级合约（这将添加多签钱包功能）
    const MyToken = await ethers.getContractFactory("MyToken");
    const upgradedToken = await upgrades.upgradeProxy(deploymentInfo.proxyAddress, MyToken);
    await upgradedToken.waitForDeployment();
    
    // 获取新的实现合约地址
    const newImplementationAddress = await upgrades.erc1967.getImplementationAddress(deploymentInfo.proxyAddress);
    console.log("新实现合约地址:", newImplementationAddress);
    
    console.log("\n=== 设置多签钱包地址 ===");
    
    // 现在设置多签钱包地址（只有当前所有者可以调用）
    const setMultiSigTx = await upgradedToken.setMultiSigWallet(multiSigAddress);
    await setMultiSigTx.wait();
    console.log("多签钱包地址已设置");
    
    // 验证设置
    const currentMultiSig = await upgradedToken.multiSigWallet();
    console.log("当前多签钱包地址:", currentMultiSig);
    
    // 验证升级后的合约
    console.log("\n=== 验证升级后的合约 ===");
    const tokenName = await upgradedToken.name();
    const tokenSymbol = await upgradedToken.symbol();
    const tokenVersion = await upgradedToken.version();
    const tokenMultiSig = await upgradedToken.multiSigWallet();
    
    console.log("代币名称:", tokenName);
    console.log("代币符号:", tokenSymbol);
    console.log("合约版本:", tokenVersion);
    console.log("多签钱包:", tokenMultiSig);
    
    // 更新部署信息
    const updatedDeploymentInfo = {
        ...deploymentInfo,
        multiSigWallet: {
            address: multiSigAddress,
            owners: multiSigOwners,
            requiredConfirmations: requiredConfirmations,
            deploymentTx: multiSigWallet.deploymentTransaction().hash,
            blockNumber: (await multiSigWallet.deploymentTransaction().wait()).blockNumber
        },
        implementationAddress: newImplementationAddress,
        version: tokenVersion,
        timestamp: new Date().toISOString(),
        upgradeHistory: [
            ...(deploymentInfo.upgradeHistory || []),
            {
                version: tokenVersion,
                implementationAddress: newImplementationAddress,
                timestamp: new Date().toISOString(),
                changes: "添加多签钱包管理功能"
            }
        ]
    };
    
    // 保存更新的部署信息
    fs.writeFileSync(deploymentInfoPath, JSON.stringify(updatedDeploymentInfo, null, 2));
    console.log("\n部署信息已更新:", deploymentInfoPath);
    
    // 保存多签钱包ABI
    const multiSigArtifact = await hre.artifacts.readArtifact("MultiSigWallet");
    const abiDir = path.join(__dirname, "..", "abi");
    if (!fs.existsSync(abiDir)) {
        fs.mkdirSync(abiDir, { recursive: true });
    }
    fs.writeFileSync(
        path.join(abiDir, "MultiSigWallet.json"),
        JSON.stringify(multiSigArtifact.abi, null, 2)
    );
    
    // 更新MyToken ABI
    const tokenArtifact = await hre.artifacts.readArtifact("MyToken");
    fs.writeFileSync(
        path.join(abiDir, "MyTokenUpgradeable.json"),
        JSON.stringify(tokenArtifact.abi, null, 2)
    );
    
    console.log("\n=== 部署完成 ===");
    console.log("多签钱包地址:", multiSigAddress);
    console.log("代理合约地址:", deploymentInfo.proxyAddress);
    console.log("新实现合约地址:", newImplementationAddress);
    console.log("合约版本:", tokenVersion);
    
    console.log("\n=== 重要提醒 ===");
    console.log("1. 现在铸造代币需要通过多签钱包执行");
    console.log("2. 合约升级需要通过多签钱包执行");
    console.log("3. 多签钱包需要", requiredConfirmations, "个所有者确认才能执行交易");
    console.log("4. 请妥善保管多签钱包所有者的私钥");
    console.log("5. 运行 'npx hardhat run scripts/multisig-operations.js --network localhost' 查看操作演示");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });