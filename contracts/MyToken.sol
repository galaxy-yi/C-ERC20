// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

import "@openzeppelin/contracts-upgradeable/token/ERC20/ERC20Upgradeable.sol";
import "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import "./MultiSigWallet.sol";

/**
 * @title MyToken
 * @dev 可升级的ERC20代币合约，支持转账和铸造功能，使用多签钱包管理关键权限
 */
contract MyToken is Initializable, ERC20Upgradeable, OwnableUpgradeable, UUPSUpgradeable {
    uint8 private _decimals;
    address public multiSigWallet;
    
    event MultiSigWalletChanged(address indexed oldWallet, address indexed newWallet);
    
    /// @custom:oz-upgrades-unsafe-allow constructor
    constructor() {
        _disableInitializers();
    }

    /**
     * @dev 初始化函数，替代构造函数
     * @param name 代币名称
     * @param symbol 代币符号
     * @param decimals_ 代币精度
     * @param initialSupply 初始供应量
     * @param owner 合约所有者
     * @param _multiSigWallet 多签钱包地址
     */
    function initialize(
        string memory name,
        string memory symbol,
        uint8 decimals_,
        uint256 initialSupply,
        address owner,
        address _multiSigWallet
    ) public initializer {
        __ERC20_init(name, symbol);
        __Ownable_init(owner);
        __UUPSUpgradeable_init();
        
        _decimals = decimals_;
        multiSigWallet = _multiSigWallet;
        _mint(owner, initialSupply * 10**decimals_);
    }
    
    /**
     * @dev 返回代币精度
     */
    function decimals() public view virtual override returns (uint8) {
        return _decimals;
    }
    
    /**
     * @dev 铸造新代币，只有多签钱包可以调用
     * @param to 接收地址
     * @param amount 铸造数量
     */
    function mint(address to, uint256 amount) public onlyMultiSig {
        require(to != address(0), "MyToken: mint to the zero address");
        _mint(to, amount);
    }
    
    /**
     * @dev 设置多签钱包地址，只有当前所有者可以调用
     * @param _multiSigWallet 新的多签钱包地址
     */
    function setMultiSigWallet(address _multiSigWallet) public onlyOwner {
        require(_multiSigWallet != address(0), "MyToken: invalid multisig wallet address");
        address oldWallet = multiSigWallet;
        multiSigWallet = _multiSigWallet;
        emit MultiSigWalletChanged(oldWallet, _multiSigWallet);
    }
    
    /**
     * @dev 只有多签钱包可以调用的修饰符
     */
    modifier onlyMultiSig() {
        require(msg.sender == multiSigWallet, "MyToken: caller is not the multisig wallet");
        _;
    }
    
    /**
     * @dev 批量转账
     * @param recipients 接收地址数组
     * @param amounts 转账数量数组
     */
    function batchTransfer(address[] memory recipients, uint256[] memory amounts) public {
        require(recipients.length == amounts.length, "MyToken: arrays length mismatch");
        require(recipients.length > 0, "MyToken: empty arrays");
        
        for (uint256 i = 0; i < recipients.length; i++) {
            require(recipients[i] != address(0), "MyToken: transfer to the zero address");
            transfer(recipients[i], amounts[i]);
        }
    }
    
    /**
     * @dev 销毁代币
     * @param amount 销毁数量
     */
    function burn(uint256 amount) public {
        _burn(msg.sender, amount);
    }
    
    /**
     * @dev 从指定地址销毁代币
     * @param from 销毁地址
     * @param amount 销毁数量
     */
    function burnFrom(address from, uint256 amount) public {
        uint256 currentAllowance = allowance(from, msg.sender);
        require(currentAllowance >= amount, "MyToken: burn amount exceeds allowance");
        _approve(from, msg.sender, currentAllowance - amount);
        _burn(from, amount);
    }

    /**
     * @dev 授权升级函数，只有多签钱包可以升级合约
     */
    function _authorizeUpgrade(address newImplementation) internal override onlyMultiSig {}

    /**
     * @dev 获取合约版本
     */
    function version() public pure returns (string memory) {
        return "2.0.0";
    }
}