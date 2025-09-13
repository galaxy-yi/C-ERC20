const fs = require('fs');
const path = require('path');

// 读取编译后的合约文件
const artifactPath = path.join(__dirname, '../artifacts/contracts/MyToken.sol/MyToken.json');
const contractArtifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));

// 提取ABI
const abi = contractArtifact.abi;

// 创建ABI目录
const abiDir = path.join(__dirname, '../abi');
if (!fs.existsSync(abiDir)) {
    fs.mkdirSync(abiDir, { recursive: true });
}

// 保存ABI到单独的文件
const abiPath = path.join(abiDir, 'MyToken.json');
fs.writeFileSync(abiPath, JSON.stringify(abi, null, 2));

console.log('✅ ABI文件已生成:', abiPath);
console.log('📄 ABI包含以下方法:');

// 显示所有函数
abi.filter(item => item.type === 'function').forEach(func => {
    const inputs = func.inputs.map(input => `${input.type} ${input.name}`).join(', ');
    const outputs = func.outputs ? func.outputs.map(output => output.type).join(', ') : 'void';
    console.log(`   ${func.name}(${inputs}) -> ${outputs}`);
});

// 显示所有事件
const events = abi.filter(item => item.type === 'event');
if (events.length > 0) {
    console.log('\n📡 事件:');
    events.forEach(event => {
        const inputs = event.inputs.map(input => `${input.type} ${input.name}`).join(', ');
        console.log(`   ${event.name}(${inputs})`);
    });
}

module.exports = abi;