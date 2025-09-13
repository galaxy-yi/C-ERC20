const { ethers, upgrades } = require("hardhat");
const fs = require('fs');
const path = require('path');

async function main() {
    console.log("开始部署可升级的MyToken合约...");
    
    // 获取部署者账户
    const [deployer] = await ethers.getSigners();
    console.log("部署者地址:", deployer.address);
    console.log("部署者余额:", ethers.formatEther(await ethers.provider.getBalance(deployer.address)), "ETH");
    
    // 合约参数
    const tokenName = "MyToken";
    const tokenSymbol = "MTK";
    const decimals = 18;
    const initialSupply = 1000000; // 100万代币
    const owner = deployer.address;
    
    console.log("\n合约参数:");
    console.log("- 代币名称:", tokenName);
    console.log("- 代币符号:", tokenSymbol);
    console.log("- 小数位数:", decimals);
    console.log("- 初始供应量:", initialSupply);
    console.log("- 合约所有者:", owner);
    
    // 获取合约工厂
    const MyToken = await ethers.getContractFactory("MyToken");
    
    console.log("\n部署代理合约...");
    
    // 部署可升级合约
    const myToken = await upgrades.deployProxy(
        MyToken,
        [tokenName, tokenSymbol, decimals, initialSupply, owner],
        { 
            initializer: 'initialize',
            kind: 'uups'
        }
    );
    
    await myToken.waitForDeployment();
    const proxyAddress = await myToken.getAddress();
    const implementationAddress = await upgrades.erc1967.getImplementationAddress(proxyAddress);
    const adminAddress = await upgrades.erc1967.getAdminAddress(proxyAddress);
    
    console.log("\n✅ 部署成功!");
    console.log("代理合约地址:", proxyAddress);
    console.log("实现合约地址:", implementationAddress);
    console.log("管理员地址:", adminAddress);
    
    // 验证合约状态
    console.log("\n验证合约状态...");
    const name = await myToken.name();
    const symbol = await myToken.symbol();
    const totalSupply = await myToken.totalSupply();
    const ownerAddress = await myToken.owner();
    const version = await myToken.version();
    
    console.log("- 代币名称:", name);
    console.log("- 代币符号:", symbol);
    console.log("- 总供应量:", ethers.formatUnits(totalSupply, decimals));
    console.log("- 合约所有者:", ownerAddress);
    console.log("- 合约版本:", version);
    
    // 保存部署信息
    const deploymentInfo = {
        network: "localhost",
        chainId: (await ethers.provider.getNetwork()).chainId.toString(),
        proxyAddress: proxyAddress,
        implementationAddress: implementationAddress,
        adminAddress: adminAddress,
        deployer: deployer.address,
        deploymentTx: myToken.deploymentTransaction()?.hash || "N/A",
        blockNumber: await ethers.provider.getBlockNumber(),
        timestamp: new Date().toISOString(),
        contractType: "upgradeable",
        upgradeKind: "uups",
        tokenInfo: {
            name: tokenName,
            symbol: tokenSymbol,
            decimals: decimals,
            initialSupply: initialSupply,
            totalSupply: ethers.formatUnits(totalSupply, decimals)
        },
        version: version
    };
    
    // 保存到文件
    const deploymentPath = path.join(__dirname, '..', 'deployment-info-upgradeable.json');
    fs.writeFileSync(deploymentPath, JSON.stringify(deploymentInfo, null, 2));
    console.log("\n部署信息已保存到:", deploymentPath);
    
    // 提取并保存ABI
    const abiPath = path.join(__dirname, '..', 'abi', 'MyTokenUpgradeable.json');
    const artifact = await ethers.getContractFactory("MyToken");
    const abi = artifact.interface.formatJson();
    
    // 确保abi目录存在
    const abiDir = path.dirname(abiPath);
    if (!fs.existsSync(abiDir)) {
        fs.mkdirSync(abiDir, { recursive: true });
    }
    
    fs.writeFileSync(abiPath, abi);
    console.log("ABI已保存到:", abiPath);
    
    console.log("\n🎉 可升级合约部署完成!");
    console.log("\n📝 升级合约的方法:");
    console.log("1. 修改合约代码并增加版本号");
    console.log("2. 运行: npx hardhat run scripts/upgrade-contract.js --network localhost");
    
    return {
        proxy: myToken,
        proxyAddress,
        implementationAddress,
        adminAddress
    };
}

// 如果直接运行此脚本
if (require.main === module) {
    main()
        .then(() => process.exit(0))
        .catch((error) => {
            console.error("部署失败:", error);
            process.exit(1);
        });
}

module.exports = main;