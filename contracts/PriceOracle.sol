// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@chainlink/contracts/src/v0.8/shared/interfaces/AggregatorV3Interface.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title PriceOracle
 * @dev 使用Chainlink预言机获取ETH/USD价格
 */
contract PriceOracle is Ownable {
    AggregatorV3Interface internal priceFeed;
    
    // 价格更新事件
    event PriceUpdated(int256 price, uint256 timestamp);
    
    /**
     * @dev 构造函数
     * @param _priceFeed Chainlink价格预言机地址
     * 主网ETH/USD: 0x5f4eC3Df9cbd43714FE2740f5E3616155c5b8419
     * Sepolia测试网ETH/USD: 0x694AA1769357215DE4FAC081bf1f309aDC325306
     */
    constructor(address _priceFeed) Ownable(msg.sender) {
        priceFeed = AggregatorV3Interface(_priceFeed);
    }
    
    /**
     * @dev 获取最新的ETH/USD价格
     * @return price 价格（8位小数）
     * @return timestamp 价格更新时间戳
     */
    function getLatestPrice() public view returns (int256 price, uint256 timestamp) {
        (
            uint80 roundId,
            int256 answer,
            uint256 startedAt,
            uint256 updatedAt,
            uint80 answeredInRound
        ) = priceFeed.latestRoundData();
        
        require(answer > 0, "Invalid price data");
        require(updatedAt > 0, "Price data not updated");
        
        return (answer, updatedAt);
    }
    
    /**
     * @dev 获取价格预言机的详细信息
     */
    function getPriceFeedInfo() public view returns (
        string memory description,
        uint8 decimals,
        uint256 version
    ) {
        return (
            priceFeed.description(),
            priceFeed.decimals(),
            priceFeed.version()
        );
    }
    
    /**
     * @dev 获取历史价格数据
     * @param _roundId 轮次ID
     */
    function getHistoricalPrice(uint80 _roundId) public view returns (
        int256 price,
        uint256 timestamp
    ) {
        (
            uint80 roundId,
            int256 answer,
            uint256 startedAt,
            uint256 updatedAt,
            uint80 answeredInRound
        ) = priceFeed.getRoundData(_roundId);
        
        require(answer > 0, "Invalid historical price data");
        
        return (answer, updatedAt);
    }
    
    /**
     * @dev 更新价格预言机地址（仅所有者）
     * @param _newPriceFeed 新的价格预言机地址
     */
    function updatePriceFeed(address _newPriceFeed) external onlyOwner {
        require(_newPriceFeed != address(0), "Invalid address");
        priceFeed = AggregatorV3Interface(_newPriceFeed);
    }
    
    /**
     * @dev 获取当前价格预言机地址
     */
    function getPriceFeedAddress() external view returns (address) {
        return address(priceFeed);
    }
    
    /**
     * @dev 格式化价格显示（转换为美元格式）
     * @param _price 原始价格（8位小数）
     * @return 格式化后的价格字符串
     */
    function formatPrice(int256 _price) public pure returns (string memory) {
        require(_price > 0, "Price must be positive");
        
        // 将8位小数的价格转换为2位小数的美元格式
        uint256 price = uint256(_price);
        uint256 dollars = price / 1e8;
        uint256 cents = (price % 1e8) / 1e6;
        
        return string(abi.encodePacked(
            "$",
            _uint2str(dollars),
            ".",
            _uint2str(cents / 10),
            _uint2str(cents % 10)
        ));
    }
    
    /**
     * @dev 将uint转换为字符串
     */
    function _uint2str(uint256 _i) internal pure returns (string memory) {
        if (_i == 0) {
            return "0";
        }
        uint256 j = _i;
        uint256 len;
        while (j != 0) {
            len++;
            j /= 10;
        }
        bytes memory bstr = new bytes(len);
        uint256 k = len;
        while (_i != 0) {
            k = k - 1;
            uint8 temp = (48 + uint8(_i - _i / 10 * 10));
            bytes1 b1 = bytes1(temp);
            bstr[k] = b1;
            _i /= 10;
        }
        return string(bstr);
    }
}